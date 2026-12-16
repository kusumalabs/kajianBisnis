<?php

namespace App\Models;

use CodeIgniter\Model;

class KajianModel extends Model
{
    protected $table         = 'kajian';
    protected $allowedFields = ['jenis', 'tahun', 'pelabuhan', 'cabang', 'program', 'penyusun',
        'investasi', 'hasil', 'payback', 'npv', 'irr', 'wacc', 'link'];
    protected array $casts = ['id' => 'int', 'tahun' => 'int', 'investasi' => '?float',
        'npv' => '?float', 'irr' => '?float', 'wacc' => '?float'];

    /** Semua kajian satu jenis, dengan nomor urut 1..N. */
    public function semua(string $jenis): array
    {
        $rows = $this->select('id, tahun, pelabuhan, cabang, program, penyusun, investasi, hasil, payback, npv, irr, wacc, link')
            ->where('jenis', $jenis)->orderBy('id')->findAll();
        foreach ($rows as $i => &$row) {
            $row['no'] = $i + 1;
        }

        return $rows;
    }

    /**
     * Angka format Indonesia atau Inggris menjadi format database. Kosong = null.
     * Isian yang bukan angka dikembalikan apa adanya supaya ditolak validasi.
     */
    public static function angka(string $teks, bool $persen = false): ?string
    {
        $s = preg_replace('/rp|%|\s/i', '', $teks);
        if ($s === '') {
            return null;
        }

        $koma    = substr_count($s, ',');
        $titik   = substr_count($s, '.');
        $desimal = '';
        if ($koma && $titik) {
            $desimal = strrpos($s, ',') > strrpos($s, '.') ? ',' : '.';
        } elseif ($koma === 1) {
            $desimal = ',';
        } elseif ($titik === 1 && ($persen || ! preg_match('/^[-+]?\d{1,3}\.\d{3}$/', $s))) {
            $desimal = '.'; // "1.234" dibaca seribu untuk rupiah, 1,234 untuk persen
        }

        $s = str_replace($desimal === ',' ? '.' : ',', '', $s);
        $s = $desimal === '' ? str_replace('.', '', $s) : str_replace($desimal, '.', $s);

        return is_numeric($s) ? $s : $teks;
    }
}
