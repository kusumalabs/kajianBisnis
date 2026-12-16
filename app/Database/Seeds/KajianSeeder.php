<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

/** Data dari "Dashboard Kajian Bisnis - Kel Puncak.xlsx", urutannya sama dengan kolom No di Excel. */
class KajianSeeder extends Seeder
{
    public function run()
    {
        if ($this->db->table('kajian')->countAllResults() > 0) {
            return;
        }

        $file   = fopen(__DIR__ . '/data/kajian.csv', 'rb');
        $header = fgetcsv($file, null, ',', '"', '');
        $rows   = [];
        while ($baris = fgetcsv($file, null, ',', '"', '')) {
            $rows[] = array_combine($header, array_map(static fn ($v) => $v === '' ? null : $v, $baris));
        }
        fclose($file);

        $this->db->table('kajian')->insertBatch($rows);
    }
}
