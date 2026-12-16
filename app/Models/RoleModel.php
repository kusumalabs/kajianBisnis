<?php

namespace App\Models;

use CodeIgniter\Model;

class RoleModel extends Model
{
    /** Semua menu dan aksi aplikasi. Checklist hak akses dan route dibangun dari sini. */
    public const MENU = [
        'pelabuhan' => 'Kajian Pelabuhan',
        'kapal'     => 'Kajian Kapal',
        'users'     => 'Pengguna',
        'roles'     => 'Role & Hak Akses',
    ];
    public const AKSI  = ['lihat' => 'Lihat', 'tambah' => 'Tambah', 'ubah' => 'Ubah', 'hapus' => 'Hapus'];
    public const GUEST = ['pelabuhan.lihat', 'kapal.lihat'];

    protected $table         = 'roles';
    protected $allowedFields = ['nama', 'keterangan', 'akses'];
    protected array $casts   = ['id' => 'int', 'master' => 'int', 'akses' => 'json-array'];

    public static function semuaAkses(): array
    {
        $hasil = [];
        foreach (array_keys(self::MENU) as $menu) {
            foreach (array_keys(self::AKSI) as $aksi) {
                $hasil[] = "{$menu}.{$aksi}";
            }
        }

        return $hasil;
    }

    /** Akses efektif dari baris role, atau dari user hasil UserModel::sekarang(). null = guest. */
    public static function akses(?array $role): array
    {
        if (! $role) {
            return self::GUEST;
        }

        return $role['master'] ? self::semuaAkses() : $role['akses'];
    }

    /**
     * Mencegah user menaikkan aksesnya sendiri: role master hanya bisa diatur user master,
     * role lain hanya jika semua aksesnya juga dimiliki $aktor.
     */
    public static function bolehAtur(array $aktor, array $role): bool
    {
        return $aktor['master'] || (! $role['master'] && array_diff($role['akses'], $aktor['akses']) === []);
    }
}
