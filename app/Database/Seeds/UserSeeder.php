<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;
use RuntimeException;

/** Membuat master user pertama dari seed.adminEmail dan seed.adminPassword di .env. */
class UserSeeder extends Seeder
{
    public function run()
    {
        if ($this->db->table('users')->countAllResults() > 0) {
            return;
        }

        $email    = (string) env('seed.adminEmail');
        $password = (string) env('seed.adminPassword');
        if ($email === '' || strlen($password) < 8) {
            throw new RuntimeException('Isi seed.adminEmail dan seed.adminPassword (minimal 8 karakter) di .env.');
        }

        $this->db->table('users')->insert([
            'nama'          => 'Administrator',
            'email'         => strtolower($email),
            'password_hash' => password_hash($password, PASSWORD_DEFAULT),
            'role_id'       => $this->db->table('roles')->where('master', 1)->get()->getRow()->id,
        ]);
    }
}
