# Dashboard Kajian Bisnis

CodeIgniter 4.7, PHP 8.2 ke atas (ekstensi `intl`, `mbstring`, `mysqli`), MySQL 8 atau MariaDB 10.4 ke atas.

## Pemasangan

```
composer install
copy .env.example .env
mysql -u root -e "CREATE DATABASE kajianbisnis CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
mysql -u root kajianbisnis < database/schema.sql
php spark db:seed DatabaseSeeder
```

Isi koneksi database, `seed.adminEmail`, dan `seed.adminPassword` di `.env` sebelum menjalankan seeder.
Buka `http://localhost/kajianbisnis/`. Seeder tidak mengisi tabel yang sudah ada datanya.

## Hak akses

Tanpa login, aplikasi berjalan dalam mode guest: hanya melihat kajian, diperbarui tiap 30 detik.

Setelah login, menu dan tombol mengikuti role. Role diatur di menu Role & Hak Akses dengan checklist
Lihat, Tambah, Ubah, dan Hapus untuk setiap menu. Perubahan langsung berlaku tanpa login ulang.

- Role `Administrator` (kolom `master = 1`) selalu punya akses penuh dan tidak bisa diubah atau dihapus.
- User lain hanya bisa mengatur role dan user yang aksesnya tidak melebihi aksesnya sendiri.
- Daftar menu dan aksi ada di `app/Models/RoleModel.php`. Route dan checklist dibuat dari daftar itu.

## Tes

Butuh database `kajianbisnis_test` (tabelnya dibuat ulang di setiap tes).

```
vendor/bin/phpunit --no-coverage
```

## Server produksi

Arahkan document root ke folder `public/`, pakai HTTPS, lalu isi `app.baseURL` dan set
`cookie.secure = true` di `.env`. Di Nginx, `.htaccess` tidak berlaku, jadi document root wajib ke `public/`.
