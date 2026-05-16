# Rust workspace

Reserved for Rust crates. `rules_rust` is declared in `MODULE.bazel` but no
targets are active until the first crate lands.

When adding the first crate:

1. Add the `rust` extension wiring in `MODULE.bazel`:
   ```python
   rust = use_extension("@rules_rust//rust:extensions.bzl", "rust")
   rust.toolchain(edition = "2021", versions = ["1.81.0"])
   use_repo(rust, "rust_toolchains")
   register_toolchains("@rust_toolchains//:all")
   ```
2. Create `crates/Cargo.toml` workspace and the first crate directory.
3. Generate `Cargo.Bazel.lock` via `CARGO_BAZEL_REPIN=1 bazel sync --only=crates`.
