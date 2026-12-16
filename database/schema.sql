-- Skema Dashboard Kajian Bisnis (MySQL 8 / MariaDB 10.4+)
-- Impor ke database kosong, lalu isi data dengan: php spark db:seed DatabaseSeeder

-- master = 1: selalu punya semua akses dan tidak bisa diubah atau dihapus dari aplikasi.
-- akses: daftar "menu.aksi", contoh ["pelabuhan.lihat","pelabuhan.tambah"].
CREATE TABLE roles (
    id         INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    nama       VARCHAR(60) NOT NULL,
    keterangan VARCHAR(200) NULL,
    master     TINYINT(1) NOT NULL DEFAULT 0,
    akses      JSON NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_roles_nama (nama)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE users (
    id            INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    nama          VARCHAR(100) NOT NULL,
    email         VARCHAR(190) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role_id       INT UNSIGNED NOT NULL,
    aktif         TINYINT(1) NOT NULL DEFAULT 1,
    created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_users_email (email),
    CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- pelabuhan dan cabang hanya terisi untuk jenis 'pelabuhan'.
-- irr dan wacc disimpan dalam persen: 13.25 berarti 13,25%.
CREATE TABLE kajian (
    id         INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    jenis      ENUM('pelabuhan', 'kapal') NOT NULL,
    tahun      SMALLINT UNSIGNED NOT NULL,
    pelabuhan  VARCHAR(150) NULL,
    cabang     VARCHAR(150) NULL,
    program    VARCHAR(500) NOT NULL,
    penyusun   VARCHAR(150) NULL,
    investasi  DECIMAL(20,2) NULL,
    hasil      ENUM('Layak', 'Tidak Layak') NULL,
    payback    VARCHAR(50) NULL,
    npv        DECIMAL(20,2) NULL,
    irr        DECIMAL(9,4) NULL,
    wacc       DECIMAL(9,4) NULL,
    link       VARCHAR(2000) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    KEY idx_kajian_jenis (jenis)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
