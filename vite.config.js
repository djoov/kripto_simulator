import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';

export default defineConfig({
    plugins: [
        laravel({
            input: ['resources/js/app.js', 'resources/js/learn.js'],
            refresh: true,
        }),
    ],
    build: { chunkSizeWarningLimit: 700 },
    server: {
        watch: {
            ignored: ['**/storage/framework/views/**'],
        },
    },
});
