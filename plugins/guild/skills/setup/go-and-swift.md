# Go and Swift

Both use their own toolchain, with no package to install.

| Check  | Go                            | Swift                                      |
| ------ | ----------------------------- | ------------------------------------------ |
| Format | `gofmt -l -w .`               | `swift format --in-place --recursive .`    |
| Lint   | `go vet ./...`                | `swift format lint --strict --recursive .` |
| Test   | `go test ./...`               | `swift test`                               |
| Build  | `go build -o /dev/null ./...` | `swift build`                              |

- `-o /dev/null` keeps a program from leaving its binary in the repository.
- Apple's Command Line Tools have no test library, so `swift test` stops at `no such module 'Testing'`. Use the swift.org toolchain then, by its path in all four commands: `~/Library/Developer/Toolchains/swift-latest.xctoolchain/usr/bin/swift`.
- Mistakes that work, by subfolder. Go: `gofmt`, a badly spaced file; `vet-wrong type`, `fmt.Sprintf("%d", "text")`; `test-wrong answer`, a test that calls `t.Fatal("wrong answer")`; `build-cannot use`, text assigned to an `int`. Swift: `format`, a badly spaced file; `lint-TypeNamesShouldBeCapitalized`, `struct planted {}`; `test-Expectation failed`, a failing test; `build-cannot convert`, text assigned to an `Int`.
