<script lang="ts" effect>
	import { Effect } from 'effect';
	import { run } from 'svelte-effect-runtime/internal/generators';
	import { createTodo, deleteTodo, listTodos, toggleTodo } from './todos.remote';

	const todos = listTodos();

	function pendingCount(items: { completed: boolean }[]) {
		return items.filter((todo) => !todo.completed).length;
	}

	const titleIssues = () => createTodo.fields.title.issues() ?? [];

	const toggleItem = (id: number, completed: boolean) =>
		Effect.gen(function* () {
			yield* toggleTodo({ id, completed });
			yield* todos.refresh();
		});

	const removeItem = (id: number) =>
		Effect.gen(function* () {
			yield* deleteTodo({ id });
			yield* todos.refresh();
		});

	const handleToggle = (id: number, completed: boolean) =>
		run(function* () {
			yield* toggleItem(id, completed);
		});

	const handleRemove = (id: number) =>
		run(function* () {
			yield* removeItem(id);
		});
</script>

<div class="min-h-screen bg-base-200">
	<div class="navbar bg-base-100 shadow-sm">
		<div class="flex-1">
			<span class="btn btn-ghost text-xl">Todos</span>
		</div>
		<div class="flex-none">
			{#if todos.loading}
				<span class="badge badge-ghost">...</span>
			{:else if todos.error}
				<span class="badge badge-error">erro</span>
			{:else if todos.ready}
				<span class="badge badge-primary">{pendingCount(todos.current ?? [])} pendentes</span>
			{/if}
		</div>
	</div>

	<main class="mx-auto flex min-h-[80vh] max-w-lg flex-col gap-4 p-4">
		<div class="card bg-base-100 shadow-xl">
			<div class="card-body gap-4">
				<h1 class="card-title">Lista de tarefas</h1>
				<p class="text-sm text-base-content/70">
					Dados persistidos no servidor com SQLite via Effect-TS e remote functions.
				</p>

				<form
					class="flex flex-col gap-2"
					{...createTodo.enhance((form) => form.submit().updates(listTodos))}
				>
					<div class="join w-full">
						<input
							{...createTodo.fields.title.as('text')}
							class="input input-bordered join-item w-full {titleIssues().length
								? 'input-error'
								: ''}"
							placeholder="Nova tarefa..."
						/>
						<button type="submit" class="btn btn-primary join-item">Adicionar</button>
					</div>

					{#each titleIssues() as issue}
						<div class="text-error text-sm">{issue.message}</div>
					{/each}
				</form>

				{#if todos.loading}
					<div class="flex items-center justify-center gap-2 py-8">
						<span class="loading loading-spinner loading-md"></span>
						<span>Carregando tarefas...</span>
					</div>
				{:else if todos.error}
					<div class="alert alert-error">
						<span>
							Erro ao carregar tarefas:
							{todos.error instanceof Error ? todos.error.message : String(todos.error)}
						</span>
					</div>
				{:else if todos.ready}
					{@const items = todos.current ?? []}
					{#if items.length === 0}
						<div class="alert">
							<span>Nenhuma tarefa ainda. Adicione a primeira acima.</span>
						</div>
					{:else}
						<ul class="flex flex-col gap-2">
							{#each items as todo (todo.id)}
								<li
									class="flex items-center gap-3 rounded-lg border border-base-300 bg-base-100 p-3"
								>
									<input
										type="checkbox"
										class="checkbox checkbox-primary"
										checked={todo.completed}
										onchange={() => handleToggle(todo.id, !todo.completed)}
									/>
									<span
										class="flex-1 {todo.completed
											? 'text-base-content/50 line-through'
											: ''}"
									>
										{todo.title}
									</span>
									<button
										type="button"
										class="btn btn-ghost btn-sm text-error"
										aria-label="Excluir tarefa"
										onclick={() => handleRemove(todo.id)}
									>
										Excluir
									</button>
								</li>
							{/each}
						</ul>
					{/if}
				{/if}
			</div>
		</div>
	</main>
</div>
