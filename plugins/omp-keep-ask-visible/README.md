# omp-keep-ask-visible

Keeps the native card for answers you submit through the built-in `ask` tool visible when oh-my-pi's Concise mode would otherwise collapse tool activity. Every other transcript block keeps its native presentation.

It registers one transcript presenter. It returns `full` only for a settled, non-error `ask` call with a non-empty `details.answers` and no `timedOut`. Everything else returns `undefined`, so Ctrl+O and Concise behave as they do natively. It does not parse, copy, or re-render answers, and it does not change settings or the painter.

## Install

Add the marketplace once, then install:

```sh
omp plugin marketplace add mmindenhall/mm-omp-extensions
omp plugin install omp-keep-ask-visible@mm-omp-extensions
```

For a local checkout, link this directory instead:

```sh
omp plugin link ./plugins/omp-keep-ask-visible
```

Restart omp after installing, linking, or upgrading.

## Enable

Presenters only run when the setting is on. Open `/settings`, go to Tools → Extensions → Extension Transcript Presenters, and enable it. This sets `extensionRenderers.transcriptPresenters`.

## Behaviour

- Concise usage: a submitted `ask` answer keeps its full card.
- Ctrl+O: expands any block in full, as usual.
- Global Hidden still takes precedence: if `display.toolActivity` is `hidden`, tool activity stays hidden.
