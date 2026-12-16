<?php

namespace App\Controllers;

use CodeIgniter\Controller;
use CodeIgniter\HTTP\ResponseInterface;

abstract class BaseController extends Controller
{
    /** Mengambil hanya kunci yang diizinkan dari body JSON, selalu sebagai string. */
    protected function masukan(array $kunci): array
    {
        $json  = $this->request->getJSON(true);
        $hasil = [];
        foreach ($kunci as $k) {
            $v         = is_array($json) && is_scalar($json[$k] ?? null) ? (string) $json[$k] : '';
            $hasil[$k] = str_starts_with($k, 'password') ? $v : trim($v);
        }

        return $hasil;
    }

    protected function galat(int $kode, string $pesan): ResponseInterface
    {
        return $this->response->setStatusCode($kode)->setJSON(['message' => $pesan]);
    }

    protected function galatValidasi(): ResponseInterface
    {
        return $this->galat(422, implode(' ', $this->validator->getErrors()));
    }
}
