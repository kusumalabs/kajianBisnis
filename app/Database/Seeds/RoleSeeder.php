<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class RoleSeeder extends Seeder
{
    public function run()
    {
        if ($this->db->table('roles')->countAllResults() > 0) {
            return;
        }

        $this->db->table('roles')->insertBatch([
            ['nama' => 'Administrator', 'keterangan' => 'Akses penuh ke semua menu', 'master' => 1, 'akses' => '[]'],
            ['nama' => 'Editor', 'keterangan' => 'Mengelola data kajian', 'master' => 0, 'akses' => json_encode([
                'pelabuhan.lihat', 'pelabuhan.tambah', 'pelabuhan.ubah', 'pelabuhan.hapus',
                'kapal.lihat', 'kapal.tambah', 'kapal.ubah', 'kapal.hapus',
            ])],
        ]);
    }
}
