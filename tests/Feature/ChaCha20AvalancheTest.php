<?php

use Illuminate\Support\Facades\Http;

test('avalanche endpoint forwards the request to the crypto engine', function () {
    Http::fake([
        '*/avalanche' => Http::response([
            'target' => 'nonce',
            'bit' => 5,
            'steps' => [],
            'keystream_diff_bits' => 250,
            'keystream_diff_percent' => 48.83,
        ]),
    ]);

    $response = $this->postJson('/chacha20/avalanche', [
        'target' => 'nonce',
        'bit' => 5,
        'counter' => 1,
    ]);

    $response->assertOk()->assertJsonPath('keystream_diff_bits', 250);

    Http::assertSent(fn ($request) => str_ends_with($request->url(), '/avalanche')
        && $request['target'] === 'nonce'
        && $request['bit'] === 5
        && ! isset($request['key']));
});

test('avalanche endpoint rejects a bit index outside the target size', function (string $target, int $bit) {
    Http::fake();

    $this->postJson('/chacha20/avalanche', ['target' => $target, 'bit' => $bit])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('bit');

    Http::assertNothingSent();
})->with([
    'key bit 256' => ['key', 256],
    'nonce bit 96' => ['nonce', 96],
    'counter bit 32' => ['counter', 32],
    'negative bit' => ['key', -1],
]);

test('avalanche endpoint rejects an unknown target', function () {
    Http::fake();

    $this->postJson('/chacha20/avalanche', ['target' => 'plaintext', 'bit' => 0])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('target');
});
