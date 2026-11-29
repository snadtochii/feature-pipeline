#!/usr/bin/env bash
# guild PreToolUse env-read guard, bound by hooks/hooks.json to Bash, Read and Grep.
#
# Input:  the PreToolUse payload on stdin.
# Output: on a refusal, one fixed JSON deny object on stdout and exit 0;
#         otherwise no output and exit 0.
#
# The harness treats any exit status other than 0 and 2 as a non-blocking error
# and runs the tool call anyway, so every unplanned failure is caught by the ERR
# trap and turned into the deny. A hook the harness kills at its timeout lets the
# call through the same way, so every pass over the payload is linear in its size
# and a payload over max_input bytes is refused before any pass. The script calls
# no external command — the JSON is read with bash built-ins — so a machine
# without jq, grep or sed runs it the same way. Targets bash 3.2.

set -o errtrace
set -f
LC_ALL=C
# macOS volumes are case-insensitive by default, so .ENV opens .env there.
shopt -s nocasematch

DENY='{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"guild env-read guard: reading env or key files, or printing the environment, is blocked. Use .env.example, a value the user already shared, or ask the user."}}'
DENY_SIZE='{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"guild env-read guard: the payload is over 64 KB, too large to check. Write long content with the Write tool, or split the command."}}'
max_input=65536

deny() {
    printf '%s\n' "$DENY"
    exit 0
}
trap deny ERR

bs='\'
q='"'
sq="'"
nl=$'\n'
tab=$'\t'
cr=$'\r'
SEP=$'\002'
RDR=$'\003'
pat_unquoted="[ ${tab}\"'\\\\;&|()\`\$<>#]"
pat_double="[\"\\\\\$]"
pat_heredoc="[\\\\\$\`]"
name_delims=$' \t\n\r\v\f!"#$%&\'()+,/:;<=>@\\^`{|}~'
for hi in 8 9 a b c d e f; do
    for lo in 0 1 2 3 4 5 6 7 8 9 a b c d e f; do
        printf -v ch "\\x$hi$lo"
        name_delims+=$ch
    done
done
environ_re='/proc/[^[:space:]]*environ'

input=""
IFS= read -r -d '' input || true
if [ "${#input}" -gt "$max_input" ]; then
    printf '%s\n' "$DENY_SIZE"
    exit 0
fi

# Decodes the JSON string body that starts at $1 (just past its opening quote)
# into $unescaped; fails when the string has no closing quote.
json_string() {
    local rest=$1 head out="" part tail c hex ch esc=0
    head=${rest%%[\"\\]*}
    if [ "${rest:${#head}:1}" = "$q" ]; then
        unescaped=$head
        return 0
    fi
    local oldifs=$IFS
    IFS=$bs
    local -a parts=($rest)
    IFS=$oldifs
    for part in "${parts[@]+"${parts[@]}"}"; do
        if [ "$esc" -eq 1 ]; then
            if [ -z "$part" ]; then
                out+=$bs
                esc=0
                continue
            fi
            c=${part:0:1}
            tail=${part:1}
            case "$c" in
                n) out+=$nl ;;
                t) out+=$tab ;;
                r) out+=$cr ;;
                b|f) out+=' ' ;;
                u)
                    hex=${part:1:4}
                    tail=${part:5}
                    case "$hex" in
                        000a) ch=$nl ;;
                        0009) ch=$tab ;;
                        000d) ch=$cr ;;
                        00[2-7][0-9a-f]) printf -v ch "\\x${hex:2:2}" ;;
                        *) ch=' ' ;;
                    esac
                    out+=$ch
                    ;;
                *) out+=$c ;;
            esac
            part=$tail
        fi
        esc=1
        head=${part%%\"*}
        if [ "${#head}" -lt "${#part}" ]; then
            unescaped=$out$head
            return 0
        fi
        out+=$part
    done
    return 1
}

json_field() {
    local re='"'"$1"'"[[:space:]]*:[[:space:]]*"(.*)$'
    field=""
    found=0
    if [[ $input =~ $re ]] && json_string "${BASH_REMATCH[1]}"; then
        found=1
        field=$unescaped
    fi
}

# $1 starts with .env; true for .env and .env.<anything> other than .env.example.
is_env_name() {
    local next=${1:4:1}
    if [[ $1 == .env.example ]]; then
        return 1
    fi
    if [ -z "$next" ]; then
        return 0
    fi
    if [[ $next == [A-Za-z0-9] ]]; then
        return 1
    fi
    return 0
}

is_secret_name() {
    case "$1" in
        .env.example) return 1 ;;
        .env|.env.*|.npmrc|*.pem|*.key|*.p12) return 0 ;;
    esac
    return 1
}

# Sets $component to the part of $1 after its last slash. `${1##*/}` would do
# the same, but bash 3.2 runs it in time quadratic in the length of $1.
last_component() {
    component=$1
    if [[ $1 != */* ]]; then
        return 0
    fi
    local oldifs=$IFS
    IFS=/
    local -a parts=($1)
    IFS=$oldifs
    component=""
    if [[ $1 != */ ]] && [ "${#parts[@]}" -gt 0 ]; then
        component=${parts[${#parts[@]}-1]}
    fi
}

is_secret_path() {
    local p=$1
    if [[ $p == */ ]]; then
        p=${p%/}
    fi
    last_component "$p"
    is_secret_name "$component"
}

is_secret_glob() {
    local g=$1 tok t
    local env_re='\.env(.*)$'
    local key_re='([.{,]|^)(pem|key|p12)([^A-Za-z0-9]|$)'
    local oldifs=$IFS
    IFS=$' \t/{},'
    local -a toks=($g)
    IFS=$oldifs
    for tok in "${toks[@]+"${toks[@]}"}"; do
        t=$tok
        while [[ $t =~ $env_re ]]; do
            if is_env_name "${BASH_REMATCH[0]}"; then
                return 0
            fi
            t=${BASH_REMATCH[1]}
        done
        if [[ $tok == *npmrc* ]]; then
            if [[ $tok == .npmrc ]] || { [[ $tok == *[*?[]* ]] && [[ .npmrc == $tok ]]; }; then
                return 0
            fi
        fi
    done
    if [[ $g =~ $key_re ]]; then
        return 0
    fi
    return 1
}

# A bare `cp <src> <dst>` of a .env or .env.* file to the same basename
# elsewhere copies the file without showing it.
copies_env_file() {
    local cmd=$1
    if [ "${#cmd}" -gt 4096 ]; then
        return 1
    fi
    local ops='[^][:space:];&|<>`$()*?"'\''~\{}!#[]+'
    local cp_re='^[[:space:]]*cp[[:space:]]+('"$ops"')[[:space:]]+('"$ops"')[[:space:]]*$'
    if [[ $cmd =~ $cp_re ]]; then
        local src=${BASH_REMATCH[1]} dst=${BASH_REMATCH[2]} src_name dst_name
        if [[ $src == /dev/* || $dst == /dev/* ]]; then
            return 1
        fi
        last_component "$src"
        src_name=$component
        last_component "$dst"
        dst_name=$component
        if [[ $src_name == .env || $src_name == .env.* ]] && [ "$src_name" = "$dst_name" ]; then
            return 0
        fi
    fi
    return 1
}

# Sets $scan to $1 with every quote and backslash removed, so `.e""nv` and
# `.\env` read as the name the shell opens.
strip_quotes() {
    local oldifs=$IFS
    IFS="$q$sq$bs"
    local -a parts=($1)
    IFS=$oldifs
    scan=""
    if [ "${#parts[@]}" -gt 0 ]; then
        printf -v scan '%s' "${parts[@]}"
    fi
}

names_env_file() {
    local tok oldifs=$IFS
    IFS=$name_delims
    local -a toks=($1)
    IFS=$oldifs
    for tok in "${toks[@]+"${toks[@]}"}"; do
        case "$tok" in
            .env*)
                if is_env_name "$tok"; then
                    return 0
                fi
                ;;
            .e*|*env*)
                if [[ $tok == *[*?[]* ]] && [[ .env == $tok ]]; then
                    return 0
                fi
                ;;
        esac
    done
    return 1
}

# Shell tokenizer: fills $toks with the command's words, the SEP mark between
# commands and the RDR mark before a redirection target. Quotes and escapes are
# resolved, so a quoted word stays one word, and a quoted or escaped separator
# is text. A heredoc body is read as commands when its line names a shell;
# otherwise it is skipped (quoted delimiter) or read for `$(` and backticks.
# `<<` inside `((…))` or `$((…))` is a shift. Every step consumes input, and
# each line, empty ones included, is scanned on its own.
#
# $pstack holds one mark per open paren or backtick: U a command, D a `$(`
# inside double quotes, H a `$(` in a heredoc body, h a backtick in one,
# A arithmetic.

end_word() {
    if [ "$inw" -eq 1 ]; then
        toks[${#toks[@]}]=$w
        case "$w" in
            sh|bash|zsh|dash|ksh|source|.|eval|*/sh|*/bash|*/zsh|*/dash|*/ksh) line_shell=1 ;;
        esac
        if [ "$hd_want" -eq 1 ]; then
            hd_delim[${#hd_delim[@]}]=$w
            hd_quoted[${#hd_quoted[@]}]=$wq
            hd_dash[${#hd_dash[@]}]=$hd_dash_next
            hd_want=0
        fi
    fi
    w=""
    inw=0
    wq=0
}

mark_sep() {
    toks[${#toks[@]}]=$SEP
}

mark_redirect() {
    toks[${#toks[@]}]=$RDR
}

start_heredoc() {
    hd_active=1
    if [ "$hd_shell" -eq 1 ]; then
        mode=U
        hd_code=1
        hd_pstack=$pstack
    elif [ "${hd_quoted[$hd_i]}" = 1 ]; then
        mode=Q
    else
        mode=H
    fi
}

in_arith() {
    if [ -n "$pstack" ] && [ "${pstack:${#pstack}-1}" = A ]; then
        return 0
    fi
    return 1
}

# Called just past a `(` or `$(`: a second `(` opens arithmetic.
arith_open() {
    if [ "${rest:0:1}" = '(' ]; then
        rest=${rest:1}
        pstack+=A
    fi
}

close_paren() {
    local top
    if [ -z "$pstack" ]; then
        return 0
    fi
    # A shell-fed heredoc body cannot close a mark it did not open, such as
    # the `$(` around `out=$(bash <<'EOF'`; its `)` (a case arm) only separates.
    if [ "$hd_code" -eq 1 ] && [ "${#pstack}" -le "${#hd_pstack}" ]; then
        return 0
    fi
    top=${pstack:${#pstack}-1}
    pstack=${pstack:0:${#pstack}-1}
    if [ "$top" = D ]; then
        mode=D
        inw=1
        wq=1
    elif [ "$top" = H ]; then
        mode=H
    fi
}

# A backtick in mode U closes one opened in a heredoc body, else only separates.
close_backtick() {
    if [ -n "$pstack" ] && [ "${pstack:${#pstack}-1}" = h ]; then
        pstack=${pstack:0:${#pstack}-1}
        mode=H
    fi
}

redirection() {
    if in_arith; then
        end_word
        return 0
    fi
    if [ "$inw" -eq 1 ] && [ "$wq" -eq 0 ] && [[ $w =~ ^[0-9]+$ ]]; then
        w=""
        inw=0
    fi
    end_word
    if [ "$c2" = '(' ]; then
        mark_sep
        pstack+=U
        rest=${rest:1}
        return 0
    fi
    if [ "$c" = '<' ] && [ "$c2" = '<' ]; then
        rest=${rest:1}
        if [ "${rest:0:1}" = '<' ]; then
            rest=${rest:1}
            mark_redirect
            return 0
        fi
        if [ "$hd_code" -eq 1 ]; then
            hd_unsafe=1
        fi
        hd_dash_next=0
        if [ "${rest:0:1}" = '-' ]; then
            hd_dash_next=1
            rest=${rest:1}
        fi
        mark_redirect
        hd_want=1
        return 0
    fi
    case "$c2" in
        '>'|'&'|'|') rest=${rest:1} ;;
    esac
    mark_redirect
}

char_unquoted() {
    case "$c" in
        ' '|"$tab") end_word ;;
        "$q") mode=D; inw=1; wq=1 ;;
        "$sq") mode=S; inw=1; wq=1 ;;
        "$bs")
            if [ -z "$c2" ]; then
                cont=1
            else
                w+=$c2
                inw=1
                wq=1
                rest=${rest:1}
            fi
            ;;
        ';'|'|') end_word; mark_sep ;;
        '`') end_word; mark_sep; close_backtick ;;
        '&')
            end_word
            if [ "$c2" = '>' ]; then
                rest=${rest:1}
                if [ "${rest:0:1}" = '>' ]; then
                    rest=${rest:1}
                fi
                mark_redirect
            else
                mark_sep
            fi
            ;;
        '(')
            end_word
            mark_sep
            if in_arith; then
                pstack+=A
            else
                pstack+=U
                arith_open
            fi
            ;;
        ')') end_word; mark_sep; close_paren ;;
        '#')
            if [ "$inw" -eq 1 ]; then
                w+=$c
            else
                rest=""
                tail=""
            fi
            ;;
        '$')
            if [ "$c2" = '(' ]; then
                end_word
                mark_sep
                pstack+=U
                rest=${rest:1}
                arith_open
            else
                w+=$c
                inw=1
            fi
            ;;
        *) redirection ;;
    esac
}

char_double() {
    case "$c" in
        "$q") mode=U ;;
        "$bs")
            case "$c2" in
                '') cont=1 ;;
                "$q"|"$bs"|'$'|'`') w+=$c2; rest=${rest:1} ;;
                *) w+=$c ;;
            esac
            ;;
        *)
            if [ "$c2" = '(' ]; then
                end_word
                mark_sep
                pstack+=D
                mode=U
                rest=${rest:1}
                arith_open
            else
                w+=$c
            fi
            ;;
    esac
}

char_heredoc() {
    if [ "$c" = "$bs" ]; then
        # bash joins a body line ending in an unescaped backslash to the next
        # one before it looks for the delimiter, so a split delimiter
        # (`EO\`, `F`) ends the body where this scan would not; refuse it.
        if [ -z "$c2" ]; then
            hd_unsafe=1
        fi
        rest=${rest:1}
    elif [ "$c" = '`' ]; then
        mark_sep
        pstack+=h
        mode=U
    elif [ "$c2" = '(' ]; then
        mark_sep
        pstack+=H
        mode=U
        rest=${rest:1}
        arith_open
    fi
}

line_end() {
    line_joined=0
    case "$mode" in
        U)
            if [ "$cont" -eq 1 ]; then
                cont=0
                line_joined=1
                return 0
            fi
            end_word
            mark_sep
            if [ "$hd_active" -eq 0 ] && [ "$hd_i" -lt "${#hd_delim[@]}" ]; then
                if [ "$line_shell" -eq 1 ]; then
                    shell_heredoc=1
                fi
                if [ "$read_code" -eq 1 ]; then
                    hd_shell=$line_shell
                fi
                start_heredoc
            fi
            line_shell=0
            ;;
        D)
            if [ "$cont" -eq 1 ]; then
                cont=0
            else
                w+=' '
            fi
            ;;
        S) w+=' ' ;;
    esac
}

# $2 is 1 to read the body of a heredoc fed to a shell as that shell's
# commands, 0 to read every body as the outer shell does (skipped behind a
# quoted delimiter, else read for `$(` and backticks); sets $shell_heredoc when
# a heredoc is fed to a shell. Fails when a heredoc never reaches its delimiter.
tokenize_command() {
    local read_code=$2
    local line rest tail chunk c c2 probe window=256
    local mode=U pstack="" cont=0 hd_active=0 hd_dash_next=0 hd_want=0 hd_i=0
    local hd_shell=0 hd_code=0 hd_unsafe=0 hd_pstack="" line_shell=0 line_joined=0 ran=0
    local w="" inw=0 wq=0
    local -a hd_delim hd_quoted hd_dash
    toks=()
    # A here-string yields at least one line, so a loop that never ran means the
    # here-string itself failed (no writable temp directory on bash 3.2).
    while IFS= read -r line; do
        ran=1
        if [ "$mode" = Q ] || [ "$mode" = H ] || [ "$hd_code" -eq 1 ]; then
            probe=$line
            if [ "${hd_dash[$hd_i]}" = 1 ]; then
                probe=${probe#"${probe%%[!$tab]*}"}
            fi
            if [ "$probe" = "${hd_delim[$hd_i]}" ]; then
                if [ "$hd_code" -eq 1 ]; then
                    # A shell-fed body that leaves a paren, a backtick, a quote
                    # or a line continuation open does not parse on its own;
                    # refuse it rather than carry its state into the outer
                    # command.
                    if [ "$pstack" != "$hd_pstack" ] || [ "$mode" != U ] || [ "$line_joined" -eq 1 ]; then
                        hd_unsafe=1
                    fi
                    end_word
                    mark_sep
                    cont=0
                    hd_code=0
                fi
                hd_i=$((hd_i + 1))
                if [ "$hd_i" -lt "${#hd_delim[@]}" ]; then
                    start_heredoc
                else
                    mode=U
                    hd_active=0
                    hd_delim=()
                    hd_quoted=()
                    hd_dash=()
                    hd_i=0
                fi
                continue
            fi
            if [ "$mode" = Q ]; then
                continue
            fi
        fi
        rest=${line:0:$window}
        tail=${line:$window}
        while [ -n "$rest" ] || [ -n "$tail" ]; do
            if [ "${#rest}" -lt 8 ] && [ -n "$tail" ]; then
                rest+=${tail:0:$window}
                tail=${tail:$window}
            fi
            case "$mode" in
                U) chunk=${rest%%$pat_unquoted*} ;;
                D) chunk=${rest%%$pat_double*} ;;
                S) chunk=${rest%%"$sq"*} ;;
                *) chunk=${rest%%$pat_heredoc*} ;;
            esac
            if [ "$mode" != H ] && [ -n "$chunk" ]; then
                w+=$chunk
                inw=1
            fi
            if [ "$((${#rest} - ${#chunk}))" -lt 4 ] && [ -n "$tail" ]; then
                rest=${rest:${#chunk}}
                rest+=${tail:0:$window}
                tail=${tail:$window}
                continue
            fi
            if [ "${#chunk}" -eq "${#rest}" ]; then
                break
            fi
            c=${rest:${#chunk}:1}
            c2=${rest:${#chunk}+1:1}
            rest=${rest:${#chunk}+1}
            case "$mode" in
                U) char_unquoted ;;
                D) char_double ;;
                S) mode=U ;;
                *) char_heredoc ;;
            esac
        done
        line_end
    done <<< "$1"
    if [ "$ran" -eq 0 ]; then
        return 1
    fi
    end_word
    mark_sep
    if [ "$mode" = Q ] || [ "$mode" = H ] || [ "$hd_code" -eq 1 ] || [ "$hd_unsafe" -eq 1 ] || [ "$hd_i" -lt "${#hd_delim[@]}" ]; then
        return 1
    fi
    return 0
}

# $1 is the wrapper, $2 one of its option words; true when the word after $2
# is that option's argument (`sudo -u <user>`, `env -u <name>`).
option_takes_argument() {
    local letters="" longs="" cluster prefix
    case "$1" in
        sudo)
            letters=ughpCDrtUTacR
            longs=' --user --group --host --prompt --chdir --role --type --other-user --close-from --chroot --login-class --auth-type --command-timeout '
            ;;
        env)
            letters=uCPLU
            longs=' --unset --chdir '
            ;;
        time)
            letters=fo
            longs=' --format --output '
            ;;
        exec) letters=a ;;
        *) return 1 ;;
    esac
    case "$2" in
        --*=*) return 1 ;;
        --*)
            if [[ $longs == *" $2 "* ]]; then
                return 0
            fi
            return 1
            ;;
    esac
    cluster=${2#-}
    if [ -z "$cluster" ] || [ -z "$letters" ]; then
        return 1
    fi
    prefix=${cluster%%[$letters]*}
    if [ "$((${#prefix} + 1))" -eq "${#cluster}" ]; then
        return 0
    fi
    return 1
}

# True when a command in $toks prints the environment: printenv; env with no
# command after its options and assignments; export, declare or typeset with
# options only; set with no word.
dumps_environment() {
    local t base wrapper="" env_tail=0 listing="" skip=0 decided=0
    for t in "${toks[@]+"${toks[@]}"}"; do
        if [ "$t" = "$SEP" ]; then
            if [ "$env_tail" -eq 1 ] || [ -n "$listing" ]; then
                return 0
            fi
            wrapper=""
            env_tail=0
            listing=""
            skip=0
            decided=0
            continue
        fi
        if [ "$t" = "$RDR" ]; then
            skip=1
            continue
        fi
        if [ "$skip" -eq 1 ]; then
            skip=0
            continue
        fi
        if [ "$decided" -eq 1 ]; then
            continue
        fi
        if [ -n "$listing" ]; then
            if [ "$listing" = set ] || [[ $t != -* ]]; then
                listing=""
                decided=1
            fi
            continue
        fi
        if [ -n "$wrapper" ] && [[ $t == -* ]]; then
            if option_takes_argument "$wrapper" "$t"; then
                skip=1
            fi
            continue
        fi
        if [[ $t =~ ^[A-Za-z_][A-Za-z0-9_]*= ]]; then
            continue
        fi
        last_component "$t"
        base=$component
        case "$base" in
            '{'|'}'|'!'|if|then|else|elif|do|while|until|time|command|builtin|exec|nohup|sudo)
                wrapper=$base
                env_tail=0
                ;;
            env)
                wrapper=env
                env_tail=1
                ;;
            printenv) return 0 ;;
            set)
                listing=set
                env_tail=0
                ;;
            export|declare|typeset)
                listing=names
                env_tail=0
                ;;
            *)
                env_tail=0
                decided=1
                ;;
        esac
    done
    return 1
}

bash_command_denied() {
    if copies_env_file "$1"; then
        return 1
    fi
    strip_quotes "$1"
    if names_env_file "$scan"; then
        return 0
    fi
    if [[ $scan =~ $environ_re ]]; then
        return 0
    fi
    # The outer shell expands an unquoted heredoc body before a shell fed by it
    # runs the result, so such a body is checked both ways.
    shell_heredoc=0
    if ! tokenize_command "$1" 0; then
        return 0
    fi
    if dumps_environment; then
        return 0
    fi
    if [ "$shell_heredoc" -eq 1 ]; then
        if ! tokenize_command "$1" 1; then
            return 0
        fi
        if dumps_environment; then
            return 0
        fi
    fi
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
        if bash_command_denied "$field"; then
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
