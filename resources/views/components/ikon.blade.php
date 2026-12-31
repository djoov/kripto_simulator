@props(['nama'])
@php
$jalur = [
    'main' => '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>',
    'jeda' => '<path d="M8 5v14M16 5v14" stroke-width="3.5"/>',
    'maju' => '<path d="M9 5l7 7-7 7"/>',
    'mundur' => '<path d="M15 5l-7 7 7 7"/>',
    'majuBanyak' => '<path d="M5 5l7 7-7 7M12 5l7 7-7 7"/>',
    'mundurBanyak' => '<path d="M19 5l-7 7 7 7M12 5l-7 7 7 7"/>',
    'salin' => '<path d="M9 9h11v11H9zM5 15H4V4h11v1"/>',
    'centang' => '<path d="M4 12.5l5.5 5.5L20 7"/>',
    'foto' => '<path d="M12 4v11M7 10.5l5 5 5-5M4 20h16"/>',
    'acak' => '<path d="M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3"/>',
    'kertas' => '<path d="M12 3a9 9 0 1 0 0 18z" fill="currentColor"/><circle cx="12" cy="12" r="9"/>',
    'berkas' => '<path d="M6 3h8l5 5v13H6zM14 3v5h5"/>',
    'tambah' => '<path d="M12 5v14M5 12h14"/>',
    'kurang' => '<path d="M5 12h14"/>',
    'galat' => '<path d="M12 4l9 16H3zM12 10v4.5M12 17.2v.3"/>',
][$nama];
@endphp
<svg {{ $attributes->merge(['class' => 'ikon']) }} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">{!! $jalur !!}</svg>
