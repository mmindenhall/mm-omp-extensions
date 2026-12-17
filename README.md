# mm-omp-extensions

Git-backed extensions for [oh-my-pi (omp)](https://github.com/can1357/oh-my-pi) by Mark Mindenhall. These are distributed from Git only; nothing is published to npm.

| Extension | What it does |
| --- | --- |
| [omp-chat-layout](docs/omp-chat-layout/README.md) | Styles submitted chat prompts with layouts from Prismantis. |
| [omp-keep-ask-visible](plugins/omp-keep-ask-visible/README.md) | Keeps submitted Ask answers visible in Concise mode without changing other tool output. |

The catalog is `.omp-plugin/marketplace.json`, named `mm-omp-extensions`.

## Install from Git

Install each extension through one route only. Restart omp after installing or upgrading any extension.

### Marketplace

To try the catalog from a local checkout, replace the `marketplace add` command with `omp plugin marketplace add ./` from the repository root.

```sh
omp plugin marketplace add mmindenhall/mm-omp-extensions
omp plugin install omp-chat-layout@mm-omp-extensions
omp plugin install omp-keep-ask-visible@mm-omp-extensions
```

Refresh the catalog before upgrading:

```sh
omp plugin marketplace update mm-omp-extensions
omp plugin upgrade omp-chat-layout@mm-omp-extensions
```

### Direct Git

This installs only the root package, `omp-chat-layout`. Don't also install it from the marketplace.

```sh
omp plugin install github:mmindenhall/mm-omp-extensions
```

## Local showcase

From a checkout, the local path commands work from the current checkout and don't need the remote repository name. Run them from the repository root.

Link the root package, `omp-chat-layout`:

```sh
omp plugin link .
```

Link the second extension:

```sh
omp plugin link ./plugins/omp-keep-ask-visible
```

Restart omp after linking. Don't link `omp-chat-layout` if you already installed it from Git or the marketplace.

## Publishing

These extensions aren't published to npm. Consumers install from this Git repository, so a version bump in both the package manifest and `.omp-plugin/marketplace.json` is what makes omp see an update.
