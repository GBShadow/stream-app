import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { effect } from 'svelte-effect-runtime';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [effect(), tailwindcss(), sveltekit()]
});
