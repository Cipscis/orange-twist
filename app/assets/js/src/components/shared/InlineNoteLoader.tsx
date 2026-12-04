import { h, type JSX } from 'preact';

export function InlineNoteLoader(): JSX.Element {
	return <div class="inline-note">
		<div class="content inline-note__display">&nbsp;</div>
	</div>;
}
