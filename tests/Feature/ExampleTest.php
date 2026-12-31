<?php

test('halaman simulator tampil lengkap dengan alamat endpoint-nya', function () {
    $this->get('/')
        ->assertOk()
        ->assertSee('NakamotoX')
        ->assertSee('avalanche', false)
        ->assertSee('brute-force', false);
});

test('halaman sejarah tampil', function () {
    $this->get('/learn')->assertOk()->assertSee('58 SM');
});
