import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";

type Presenter = Parameters<ExtensionAPI["registerTranscriptPresenter"]>[0];

/** Built-in `ask` results the user submitted: settled, not errors, not timed out, with answers. */
function isSubmittedAsk(block: Parameters<Presenter>[0]): boolean {
	if (block.type !== "toolCall" || block.toolName !== "ask") return false;
	if (block.isPartial || block.isError || block.result === undefined) return false;
	const details = block.result.details as { answers?: unknown; timedOut?: unknown } | undefined;
	if (details?.timedOut === true) return false;
	return Array.isArray(details?.answers) && details.answers.length > 0;
}

export default function keepAskVisible(omp: ExtensionAPI): void {
	omp.registerTranscriptPresenter(block => (isSubmittedAsk(block) ? "full" : undefined));
}
