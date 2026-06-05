import {
	createTodoEffect,
	deleteTodoEffect,
	listTodosEffect,
	toggleTodoEffect
} from '$lib/effect/todos';
import { Command, Form, Query } from 'svelte-effect-runtime';
import { Effect, Schema } from 'effect';

const CreateTodoInput = Schema.Struct({
	title: Schema.String.check(Schema.isMinLength(1, { message: 'Título é obrigatório' }))
});

export const listTodos = Query(listTodosEffect);

export const createTodo = Form(CreateTodoInput, ({ data, invalid }) =>
	Effect.gen(function* () {
		const trimmed = data.title.trim();
		if (!trimmed) {
			return yield* invalid.title('Título não pode ser apenas espaços');
		}
		return yield* createTodoEffect(trimmed);
	})
);

export const toggleTodo = Command(
	Schema.Struct({
		id: Schema.Number,
		completed: Schema.Boolean
	}),
	({ id, completed }) => toggleTodoEffect(id, completed)
);

export const deleteTodo = Command(
	Schema.Struct({ id: Schema.Number }),
	({ id }) => deleteTodoEffect(id)
);
