<!DOCTYPE html>
<html lang="id" data-kertas="putih">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="description" content="@yield('deskripsi')">
    <title>@yield('judul')</title>
    <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%23ffd400'/%3E%3Cg style='mix-blend-mode:multiply'%3E%3Ccircle cx='13' cy='14' r='8' fill='%23ff4d9d'/%3E%3Ccircle cx='20' cy='19' r='8' fill='%231674e0' fill-opacity='.85'/%3E%3C/g%3E%3C/svg%3E">
    <script>
        try { if (localStorage.getItem('theme') === 'dark') document.documentElement.dataset.kertas = 'gelap'; } catch (e) {}
    </script>
    @yield('skrip')
</head>
<body class="@yield('kelas')">
    @yield('isi')
</body>
</html>
