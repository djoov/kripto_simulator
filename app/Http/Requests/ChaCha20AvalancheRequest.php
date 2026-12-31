<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Form Request untuk endpoint /chacha20/avalanche.
 *
 * Membalik 1 bit pada key, nonce, atau counter untuk mendemonstrasikan avalanche effect.
 */
class ChaCha20AvalancheRequest extends FormRequest
{
    /** Jumlah bit yang bisa dibalik per target. */
    private const TARGET_BITS = ['key' => 256, 'nonce' => 96, 'counter' => 32];

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $maxBit = (self::TARGET_BITS[$this->input('target')] ?? 256) - 1;

        return [
            // Key: opsional. Jika diberikan, harus tepat 64 karakter hex (256-bit)
            'key'     => ['nullable', 'string', 'regex:/^[0-9a-fA-F]{64}$/'],

            // Nonce: opsional. Jika diberikan, harus tepat 24 karakter hex (96-bit)
            'nonce'   => ['nullable', 'string', 'regex:/^[0-9a-fA-F]{24}$/'],

            'counter' => ['nullable', 'integer', 'min:0', 'max:4294967295'],
            'target'  => ['required', 'in:key,nonce,counter'],
            'bit'     => ['required', 'integer', 'min:0', "max:{$maxBit}"],
        ];
    }

    public function messages(): array
    {
        return [
            'key.regex'    => 'Key harus tepat 64 karakter hexadecimal (256-bit).',
            'nonce.regex'  => 'Nonce harus tepat 24 karakter hexadecimal (96-bit).',
            'target.in'    => 'Target harus key, nonce, atau counter.',
            'bit.max'      => 'Indeks bit di luar jangkauan untuk target yang dipilih.',
        ];
    }
}
