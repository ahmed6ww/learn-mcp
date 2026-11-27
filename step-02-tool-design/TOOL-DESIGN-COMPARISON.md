# Tool design comparison

The unregistered `do_stuff` example has a vague name, no description and an unconstrained input. A model cannot tell whether it lists, creates or deletes notes, or what value to supply. `create_note` names one action, describes its purpose and return value, and requires non-empty text with a length limit. Its result includes an ID and its annotations identify it as a write. Those details help a model choose and call it, but do not guarantee correct selection: test realistic prompts in both clients.
