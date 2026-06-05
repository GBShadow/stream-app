import { getDb } from '$lib/server/db/client';
import type { Todo } from '$lib/server/db/schema';
import { todos } from '$lib/server/db/schema';
import { desc, eq } from 'drizzle-orm';
import { Context, Data, Effect, Layer } from 'effect';

export class TodoNotFound extends Data.TaggedError('TodoNotFound')<{
	readonly id: number;
}> {}

export const TodoService = Context.Service<{
	readonly list: () => Effect.Effect<Todo[], Error>;
	readonly create: (title: string) => Effect.Effect<Todo, Error>;
	readonly toggle: (id: number, completed: boolean) => Effect.Effect<Todo, TodoNotFound | Error>;
	readonly remove: (id: number) => Effect.Effect<void, TodoNotFound | Error>;
}>('TodoService');

const runDb = <A>(fn: () => A) =>
	Effect.try({
		try: fn,
		catch: (cause) => (cause instanceof Error ? cause : new Error(String(cause)))
	});

export const TodoServiceLive = Layer.succeed(TodoService, {
	list: () =>
		runDb(() => getDb().select().from(todos).orderBy(desc(todos.createdAt)).all()),

	create: (title: string) =>
		runDb(() => {
			const todo = getDb()
				.insert(todos)
				.values({ title, createdAt: new Date() })
				.returning()
				.get();

			if (!todo) {
				throw new Error('Failed to create todo');
			}

			return todo;
		}),

	toggle: (id: number, completed: boolean) =>
		Effect.gen(function* () {
			const todo = yield* runDb(() =>
				getDb()
					.update(todos)
					.set({ completed })
					.where(eq(todos.id, id))
					.returning()
					.get()
			);

			if (!todo) {
				return yield* Effect.fail(new TodoNotFound({ id }));
			}

			return todo;
		}),

	remove: (id: number) =>
		Effect.gen(function* () {
			const todo = yield* runDb(() =>
				getDb().delete(todos).where(eq(todos.id, id)).returning().get()
			);

			if (!todo) {
				return yield* Effect.fail(new TodoNotFound({ id }));
			}
		})
});

export const listTodosEffect = () =>
	Effect.gen(function* () {
		const service = yield* TodoService;
		return yield* service.list();
	});

export const createTodoEffect = (title: string) =>
	Effect.gen(function* () {
		const service = yield* TodoService;
		return yield* service.create(title);
	});

export const toggleTodoEffect = (id: number, completed: boolean) =>
	Effect.gen(function* () {
		const service = yield* TodoService;
		return yield* service.toggle(id, completed);
	});

export const deleteTodoEffect = (id: number) =>
	Effect.gen(function* () {
		const service = yield* TodoService;
		return yield* service.remove(id);
	});
