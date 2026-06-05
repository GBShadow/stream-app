import { TodoServiceLive } from '$lib/effect/todos';
import { ServerRuntime } from 'svelte-effect-runtime';

ServerRuntime.make(TodoServiceLive);
