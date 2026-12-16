<?php

namespace App\Controllers;

use App\Models\KajianModel;

class Kajian extends BaseController
{
    public function index(string $jenis)
    {
        return $this->response->setJSON(model(KajianModel::class)->semua($jenis));
    }

    public function create(string $jenis)
    {
        return $this->simpan($jenis);
    }

    // Jenis ikut dicek karena hak akses di route berlaku per jenis.
    public function update(string $jenis, int $id)
    {
        return model(KajianModel::class)->where('jenis', $jenis)->find($id) ? $this->simpan($jenis, $id) : $this->tidakAda();
    }

    public function delete(string $jenis, int $id)
    {
        $model = model(KajianModel::class);
        if (! $model->where('jenis', $jenis)->find($id)) {
            return $this->tidakAda();
        }
        $model->delete($id);

        return $this->index($jenis);
    }

    private function simpan(string $jenis, ?int $id = null)
    {
        $p = $this->masukan(['tahun', 'pelabuhan', 'cabang', 'program', 'penyusun', 'investasi',
            'hasil', 'payback', 'npv', 'irr', 'wacc', 'link']);
        $p['investasi'] = KajianModel::angka($p['investasi']);
        $p['npv']       = KajianModel::angka($p['npv']);
        $p['irr']       = KajianModel::angka($p['irr'], true);
        $p['wacc']      = KajianModel::angka($p['wacc'], true);

        // Data lama dari Excel banyak yang belum lengkap, jadi saat edit kolom ini boleh kosong.
        $wajib  = $id ? 'permit_empty' : 'required';
        $rupiah = 'permit_empty|decimal|greater_than[-1000000000000000]|less_than[1000000000000000]';
        $persen = 'permit_empty|decimal|greater_than[-100000]|less_than[100000]';
        $aturan = [
            'tahun'     => ['label' => 'Tahun', 'rules' => 'required|is_natural|greater_than_equal_to[1900]|less_than_equal_to[2100]'],
            'program'   => ['label' => 'Program Kerja', 'rules' => 'required|max_length[500]'],
            'penyusun'  => ['label' => 'Penyusun', 'rules' => "{$wajib}|max_length[150]"],
            'hasil'     => ['label' => 'Hasil Kelayakan', 'rules' => "{$wajib}|in_list[Layak,Tidak Layak]"],
            'investasi' => ['label' => 'Nilai Investasi', 'rules' => $rupiah],
            'npv'       => ['label' => 'NPV', 'rules' => $rupiah],
            'irr'       => ['label' => 'IRR', 'rules' => $persen],
            'wacc'      => ['label' => 'WACC', 'rules' => $persen],
            'payback'   => ['label' => 'Payback Periode', 'rules' => 'max_length[50]'],
            'link'      => ['label' => 'Link', 'rules' => ['permit_empty', 'max_length[2000]', 'regex_match[/^https?:\/\/\S+$/i]']],
        ];
        if ($jenis === 'pelabuhan') {
            $aturan['pelabuhan'] = ['label' => 'Pelabuhan', 'rules' => "{$wajib}|max_length[150]"];
            $aturan['cabang']    = ['label' => 'Cabang', 'rules' => "{$wajib}|max_length[150]"];
        } else {
            $p['pelabuhan'] = $p['cabang'] = null;
        }
        if (! $this->validateData($p, $aturan)) {
            return $this->galatValidasi();
        }

        $data  = array_map(static fn ($v) => $v === '' ? null : $v, $p);
        $model = model(KajianModel::class);
        $id ? $model->update($id, $data) : $model->insert($data + ['jenis' => $jenis]);

        return $this->index($jenis);
    }

    private function tidakAda()
    {
        return $this->galat(404, 'Data tidak ditemukan, mungkin sudah dihapus. Muat ulang halaman.');
    }
}
