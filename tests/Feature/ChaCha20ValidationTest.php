<?php

use Illuminate\Support\Facades\Http;

test('encrypt rejects a key that is not 64 hex characters', function (string $key) {
    Http::fake();

    $this->postJson('/chacha20/encrypt', ['plaintext' => 'halo', 'key' => $key])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('key');

    Http::assertNothingSent();
})->with([
    'too short' => [str_repeat('a', 63)],
    'non-hex' => [str_repeat('z', 64)],
]);

test('encrypt rejects a nonce that is not 24 hex characters', function () {
    Http::fake();

    $this->postJson('/chacha20/encrypt', ['plaintext' => 'halo', 'nonce' => str_repeat('0', 23)])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('nonce');

    Http::assertNothingSent();
});

test('encrypt rejects a counter outside the 32-bit range', function (int $counter) {
    Http::fake();

    $this->postJson('/chacha20/encrypt', ['plaintext' => 'halo', 'counter' => $counter])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('counter');

    Http::assertNothingSent();
})->with([
    'negative' => [-1],
    'above 2^32-1' => [4294967296],
]);

test('decrypt requires key and nonce', function () {
    Http::fake();

    $this->postJson('/chacha20/decrypt', ['ciphertext_hex' => 'abcd'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['key', 'nonce']);
});
