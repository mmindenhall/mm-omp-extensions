# omp-chat-layout

A port of **just the submitted-prompt layouts** from [“Your prompts” in Nahum Litvin’s Prismantis](https://github.com/NahumLitvin/prismantis/blob/main/docs/appearance.md#your-prompts) to the [oh-my-pi (omp)](https://github.com/can1357/oh-my-pi) terminal transcript. Use a frame, bar, or chevron to find your messages when scrolling through replies and tool output.

This is an independent implementation, not the full Prismantis plugin. It uses your existing omp theme and leaves the composer, assistant replies, tool output, code highlighting, and saved messages alone. Even `bubble` styles only your prompts. It doesn't add color overrides, reply bubbles, turn-end clocks, or message navigation.

![The same prompt and reply with native omp rendering, a right-aligned bubble, a full-width labeled frame, a wide box, a bar, and a chevron](../../preview.png)

## Install

This extension lives at the root of the [mm-omp-extensions](https://github.com/mmindenhall/mm-omp-extensions) repository. Choose one route:

From the marketplace (see the [repository README](../../README.md) to add it):

```sh
omp plugin install omp-chat-layout@mm-omp-extensions
```

Or install directly from Git:

```sh
omp plugin install github:mmindenhall/mm-omp-extensions
```

Local checkout, run from the repository root:

```sh
omp plugin link .
```

Choose only one installation method.

Restart omp. The default is a right-aligned bubble. To try a full-width frame with a label on the left, enter this in omp:

```text
/chat-layout framed full left small 24h
```

In fullscreen mode the change also redraws earlier prompts. Run `/chat-layout save` to make the current layout your global default, or `/chat-layout off` to see omp's original rendering for this session.

## Settings

Open **`/settings` → Plugins → Installed → omp-chat-layout** or use `omp plugin config` in a shell. Restart omp to pick up settings changed through the panel or CLI. Use `/chat-layout` to preview changes immediately.

| Setting | Default | Values and behavior |
| --- | --- | --- |
| `promptStyle` | `bubble` | `bubble` uses a rounded frame and omp's prompt background. `framed` omits the fill. `wide` draws a full-width box without a label. `bar` marks each line. `chevron` marks the first line. `off` restores native rendering, including no added clock. |
| `promptAlign` | `right` | `left` or `right`. Positions the label and fitted box for `bubble` and `framed`. |
| `promptWidth` | `fit` | `fit` sizes `bubble` and `framed` to their longest line, up to 75% of available width. `full` spans the transcript. |
| `bubbleLabels` | `large` | `large` or `small` sets the dot size next to **You** on `bubble` and `framed`. `off` hides the label. |
| `clock` | `off` | `12h`, `24h`, or `off`. Shows the prompt's local send time when available, with the date for other days. |

```sh
omp plugin config list omp-chat-layout
omp plugin config set omp-chat-layout promptStyle framed
omp plugin config set omp-chat-layout promptWidth full
omp plugin config delete omp-chat-layout promptWidth
```

### Session overrides

`/chat-layout` without arguments shows the current layout and available options. Supply any combination of values, in any order. Omitted settings stay unchanged. In the slash command and startup flag, use `no-label` and `no-clock` to turn those settings off; `off` by itself disables all prompt styling.

```text
/chat-layout bubble right fit no-label no-clock
/chat-layout wide 12h
/chat-layout bar
/chat-layout save
```

To start one session with a different layout:

```sh
omp --chat-layout "framed left full small 24h"
```

### Project overrides

To override individual settings in a project, merge this example into `.omp/plugin-overrides.json` in the directory where you launch omp:

```json
{
  "settings": {
    "omp-chat-layout": {
      "promptStyle": "bar",
      "clock": "24h"
    }
  }
}
```

Precedence, highest first: `/chat-layout` changes, `--chat-layout`, project overrides, global plugin settings, then defaults. `/chat-layout save` writes **all five current values** globally, including any values from the project or startup flag. It doesn't edit the project file.

## Compatibility and maintenance

Tested with omp 19.4.8 in a fullscreen terminal. The plugin wraps omp's `omp.user` terminal card painter, not a stable user-message renderer API. Changes to omp's terminal internals may require a plugin update. It doesn't style native Tern views.

```sh
omp plugin upgrade omp-chat-layout
omp plugin uninstall omp-chat-layout
```

Restart omp after upgrading or uninstalling. To develop locally instead of installing from GitHub, run `omp plugin link .` from the root of the checkout and restart omp.
