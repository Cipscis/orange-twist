import { h, render } from 'preact';

import { OrangeTwist } from 'components/OrangeTwist';
import { Accordion } from 'components/shared';
import { AllDays } from 'components/days/AllDays';
import {
	UnfinishedTaskList,
	CompletedTaskList,
} from 'components/tasks/TaskList';

const main = document.getElementById('main');
if (main === null) {
	throw new Error('Missing main element');
}

render(<OrangeTwist scrollToActiveDay>
	<AllDays />

	<Accordion
		class="orange-twist__section"
		summary={
			<h2 class="orange-twist__title">Tasks</h2>
		}
	>
		<UnfinishedTaskList />
	</Accordion>

	<Accordion
		class="orange-twist__section"
		summary={
			<h2 class="orange-twist__title">Completed tasks</h2>
		}
	>
		<CompletedTaskList />
	</Accordion>
</OrangeTwist>, main);
