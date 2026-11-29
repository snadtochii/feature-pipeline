#!/usr/bin/env bash
# guild PreToolUse env-read guard, bound by hooks/hooks.json to Bash, Read and Grep.
#
# Input:  the PreToolUse payload on stdin.
# Output: on a refusal, one fixed JSON deny object on stdout and exit 0;
#         otherwise no output and exit 0.
#
# The harness treats any exit status other than 0 and 2 as a non-blocking error
# and runs the tool call anyway, so every unplanned failure is caught by the ERR
# trap and turned into the deny. The script calls no external command — the JSON
# is read with bash regexes — so a machine without jq, grep or sed runs it the
# same way. Targets bash 3.2.

set -o errtrace
# macOS volumes are case-insensitive by default, so .ENV opens .env there.
shopt -s nocasematch

DENY='{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"guild env-read guard: reading env or key files, or printing the environment, is blocked. Use .env.example, a value the user already shared, or ask the user."}}'

deny() {
    printf '%s\n' "$DENY"
    exit 0
}
trap deny ERR

bs='\'
q='"'
slash=/
escaped_slash='\/'
nl=$'\n'
tab=$'\t'
cr=$'\r'
placeholder=$'\001'

input=""
IFS= read -r -d '' input || true

json_unescape() {
    local s=$1 hex ch
    s=${s//"$bs$bs"/"$placeholder"}
    s=${s//"$bs$q"/"$q"}
    s=${s//"$escaped_slash"/"$slash"}
    s=${s//"${bs}n"/"$nl"}
    s=${s//"${bs}t"/"$tab"}
    s=${s//"${bs}r"/"$cr"}
    local uni_re='\\u00([0-9A-Fa-f]{2})'
    while [[ $s =~ $uni_re ]]; do
        hex=${BASH_REMATCH[1]}
        case "$hex" in
            5[cC]) ch=$placeholder ;;
            [2-7][0-9A-Fa-f]) printf -v ch "\\x$hex" ;;
            *) ch=' ' ;;
        esac
        s=${s//"${bs}u00$hex"/"$ch"}
    done
    s=${s//"$placeholder"/"$bs"}
    unescaped=$s
}

json_field() {
    local re='"'"$1"'"[[:space:]]*:[[:space:]]*"((\\.|[^"\\])*)"'
    field=""
    found=0
    if [[ $input =~ $re ]]; then
        found=1
        json_unescape "${BASH_REMATCH[1]}"
        field=$unescaped
    fi
}

is_secret_name() {
    case "$1" in
        .env.example) return 1 ;;
        .env|.env.*|.npmrc|*.pem|*.key|*.p12) return 0 ;;
    esac
    return 1
}

is_secret_path() {
    local p=${1%/}
    is_secret_name "${p##*/}"
}

is_secret_glob() {
    local g=${1//.env.example/}
    local env_re='\.env([^A-Za-z0-9]|$)'
    local key_re='([.{,]|^)(pem|key|p12)([^A-Za-z0-9]|$)'
    local npmrc_re='npmrc'
    if [[ $g =~ $env_re || $g =~ $key_re || $g =~ $npmrc_re ]]; then
        return 0
    fi
    return 1
}

mentions_env_file() {
    local cmd=$1
    local scan=${cmd//.env.example/}
    local ops='[^[:space:];&|<>`$()*?"'\''~]+'
    local cp_re='^[[:space:]]*cp[[:space:]]+('"$ops"')[[:space:]]+('"$ops"')[[:space:]]*$'
    local env_re='(^|[^A-Za-z0-9_.-])\.env([^A-Za-z0-9]|$)'
    if [[ $cmd =~ $cp_re ]]; then
        local src=${BASH_REMATCH[1]} dst=${BASH_REMATCH[2]}
        local src_name=${src##*/} dst_name=${dst##*/}
        if [[ $src != /dev/* && $dst != /dev/* ]]; then
            if [[ $src == *.env && $dst == *.env ]]; then
                return 1
            fi
            if [[ $src_name == .env.* && $src_name == "$dst_name" ]]; then
                return 1
            fi
        fi
    fi
    if [[ $scan =~ $env_re ]]; then
        return 0
    fi
    return 1
}

flatten_quotes() {
    local rest=$1 out="" m inner ch
    local quoted_re='"(\\.|[^"\\])*"|'\''[^'\'']*'\'''
    while [[ $rest =~ $quoted_re ]]; do
        m=${BASH_REMATCH[0]}
        out+=${rest%%"$m"*}
        inner=${m:1:${#m}-2}
        if [[ $m == '"'* ]]; then
            inner=${inner//'$('/"$placeholder"}
        fi
        for ch in ';' '&' '|' '(' ')' '`' '$' "$nl"; do
            inner=${inner//"$ch"/ }
        done
        out+=${inner//"$placeholder"/'$('}
        rest=${rest#*"$m"}
    done
    flattened=$out$rest
}

dumps_environment() {
    flatten_quotes "${1//"$bs'"/ }"
    local s=$flattened sep seg word base redir_head
    local redir_re='[<>]' fd_re='^[0-9]*$' bare_redir_re='^[0-9]*[<>]+[|]?$'
    s=${s//'>&'/'>'}
    s=${s//'<&'/'<'}
    s=${s//'&>'/'>'}
    for sep in '&&' '||' '$(' ';' '|' '&' '(' ')' '`'; do
        s=${s//"$sep"/"$nl"}
    done
    local oldifs=$IFS
    set -f
    IFS=$nl
    local -a segs=($s)
    IFS=$oldifs
    for seg in "${segs[@]+"${segs[@]}"}"; do
        local -a words=($seg)
        local wrapped=0 env_tail=0 i=0 n=${#words[@]}
        while [ "$i" -lt "$n" ]; do
            word=${words[$i]//"$bs"/}
            if [[ $word =~ $redir_re ]]; then
                redir_head=${word%%[<>]*}
                if [[ $redir_head =~ $fd_re ]]; then
                    if [[ $word =~ $bare_redir_re ]]; then
                        i=$((i + 2))
                    else
                        i=$((i + 1))
                    fi
                    continue
                fi
                word=$redir_head
            fi
            base=${word##*/}
            if [[ $word =~ ^[A-Za-z_][A-Za-z0-9_]*= ]]; then
                i=$((i + 1))
                continue
            fi
            if [ "$wrapped" -eq 1 ] && [[ $word == -* ]]; then
                i=$((i + 1))
                continue
            fi
            case "$base" in
                '{'|'}'|'!'|if|then|else|elif|do|while|until|time|command|builtin|exec|nohup|sudo)
                    wrapped=1
                    env_tail=0
                    i=$((i + 1))
                    continue
                    ;;
                env)
                    wrapped=1
                    env_tail=1
                    i=$((i + 1))
                    continue
                    ;;
                printenv)
                    set +f
                    return 0
                    ;;
            esac
            env_tail=0
            break
        done
        if [ "$env_tail" -eq 1 ]; then
            set +f
            return 0
        fi
    done
    set +f
    return 1
}

json_field tool_name
tool_name=$field

case "$tool_name" in
    '') deny ;;
    Bash)
        json_field command
        if [ "$found" -eq 0 ]; then
            deny
        fi
        if mentions_env_file "$field" || dumps_environment "$field"; then
            deny
        fi
        ;;
    Read)
        json_field file_path
        if [ "$found" -eq 1 ] && is_secret_path "$field"; then
            deny
        fi
        ;;
    Grep)
        json_field path
        if [ "$found" -eq 1 ] && is_secret_path "$field"; then
            deny
        fi
        json_field glob
        if [ "$found" -eq 1 ] && is_secret_glob "$field"; then
            deny
        fi
        ;;
esac

exit 0
