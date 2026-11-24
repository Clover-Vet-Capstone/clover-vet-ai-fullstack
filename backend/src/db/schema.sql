-- ============================================================
-- schema.sql: membuat database Clover Vet dari nol.
-- Urutan tabel mengikuti ketergantungan foreign key.
-- ============================================================

-- ---------- Pasien ----------
CREATE TABLE pemilik (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nama_owner  VARCHAR(100) NOT NULL,
  no_hp       VARCHAR(15)  NOT NULL CHECK (no_hp ~ '^08[0-9]{9,11}$'),
  email       VARCHAR(100) CHECK (email IS NULL OR email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  alamat      TEXT,
  dibuat_pada TIMESTAMPTZ  NOT NULL DEFAULT now(),
  UNIQUE (no_hp, nama_owner)
);

CREATE TABLE hewan (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  pemilik_id    BIGINT NOT NULL REFERENCES pemilik(id),
  nama_hewan    VARCHAR(50) NOT NULL,
  jenis_hewan   VARCHAR(10) NOT NULL
                CHECK (jenis_hewan IN ('Kucing','Anjing','Kelinci','Hamster','Lainnya')),
  ras_hewan     VARCHAR(50),
  jenis_kelamin VARCHAR(10) CHECK (jenis_kelamin IN ('Jantan','Betina')),
  warna_bulu    VARCHAR(50),
  steril        BOOLEAN NOT NULL DEFAULT FALSE,
  dibuat_pada   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (pemilik_id, nama_hewan, jenis_hewan)
);

-- ---------- Layanan dan kategori ----------
-- sistem = TRUE: kategori yang dipakai skema gaji (config/skemaGaji.js), tidak bisa dihapus
CREATE TABLE kategori_layanan (
  id          SMALLINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kode        VARCHAR(30) NOT NULL UNIQUE CHECK (kode ~ '^[a-z0-9_]+$'),
  nama        VARCHAR(50) NOT NULL UNIQUE,
  sistem      BOOLEAN     NOT NULL DEFAULT FALSE,
  dibuat_pada TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE layanan (
  id          SMALLINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kode        VARCHAR(30) NOT NULL UNIQUE,
  nama        VARCHAR(50) NOT NULL UNIQUE,
  jalur       VARCHAR(10) CHECK (jalur IN ('medis','grooming')),  -- kosong = kapasitas slot tidak dicek
  aktif       BOOLEAN NOT NULL DEFAULT TRUE,
  harga       BIGINT CHECK (harga >= 0),                          -- kosong = belum bisa masuk tagihan
  kategori_id SMALLINT REFERENCES kategori_layanan(id)            -- dasar perhitungan gaji
);
CREATE INDEX idx_layanan_kategori ON layanan (kategori_id);

-- ---------- Daftar harga layanan (info untuk chatbot dan dashboard) ----------
-- Terpisah dari tabel layanan (itu keperluan booking + dasar tagihan/gaji).
-- Data awal diisi dari JSON DS lewat scripts/seedHargaLayanan.js
CREATE TABLE harga_layanan (
  id               INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kategori         VARCHAR(50)  NOT NULL CHECK (kategori ~ '^[a-z0-9_]+$'),
  nama             VARCHAR(200) NOT NULL,
  spesies          TEXT[]       NOT NULL
                   CHECK (cardinality(spesies) > 0
                          AND spesies <@ ARRAY['kucing','anjing','lainnya']),
  harga            BIGINT CHECK (harga >= 0),           -- kosong = perlu konfirmasi admin
  harga_normal     BIGINT CHECK (harga_normal >= 0),    -- harga sebelum promo
  satuan           VARCHAR(50),                         -- per kunjungan, per malam, per km, dst.
  keterangan_promo TEXT,
  catatan          TEXT,
  status           VARCHAR(20)  NOT NULL DEFAULT 'aktif'
                   CHECK (status IN ('aktif','perlu_konfirmasi')),
  aktif            BOOLEAN      NOT NULL DEFAULT TRUE,  -- FALSE = disembunyikan (pengganti hapus)
  dibuat_pada      TIMESTAMPTZ  NOT NULL DEFAULT now(),
  diperbarui_pada  TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_harga_layanan_kategori ON harga_layanan (kategori);

-- ---------- Dokter, karyawan, pengguna ----------
CREATE TABLE dokter (
  id    SMALLINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nama  VARCHAR(100) NOT NULL,
  aktif BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE karyawan (
  id             SMALLINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nama           VARCHAR(100) NOT NULL,
  jabatan        VARCHAR(20)  NOT NULL
                 CHECK (jabatan IN ('dokter','paramedis','groomer','frontliner',
                                    'paramedis_groomer','finance_marketing','lainnya')),
  dokter_id      SMALLINT UNIQUE REFERENCES dokter(id),
  gaji_pokok     BIGINT       NOT NULL DEFAULT 0 CHECK (gaji_pokok >= 0),
  aktif          BOOLEAN      NOT NULL DEFAULT TRUE,
  tanggal_masuk  DATE         NOT NULL DEFAULT ((now() AT TIME ZONE 'Asia/Jakarta')::date),
  tanggal_keluar DATE,
  dibuat_pada    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  CONSTRAINT karyawan_tanggal_check
    CHECK (tanggal_keluar IS NULL OR tanggal_keluar >= tanggal_masuk)
);

CREATE TABLE pengguna (
  id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nama_pengguna   VARCHAR(50) NOT NULL UNIQUE,
  kata_sandi_hash TEXT NOT NULL,
  peran           VARCHAR(12) NOT NULL
                  CHECK (peran IN ('superadmin','dokter','admin','paramedis')),
  karyawan_id     SMALLINT REFERENCES karyawan(id),  -- dipakai untuk menghitung fee reservasi
  aktif           BOOLEAN NOT NULL DEFAULT TRUE,
  dibuat_pada     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- Booking ----------
CREATE SEQUENCE urutan_booking_id START 1;

CREATE TABLE booking (
  booking_id         VARCHAR(20) PRIMARY KEY
                     DEFAULT ('CVB-' || lpad(nextval('urutan_booking_id')::text, 4, '0')),
  idempotency_key    VARCHAR(64) UNIQUE,
  pemilik_id         BIGINT   NOT NULL REFERENCES pemilik(id),
  hewan_id           BIGINT   NOT NULL REFERENCES hewan(id),
  layanan_id         SMALLINT NOT NULL REFERENCES layanan(id),
  dokter_id          SMALLINT REFERENCES dokter(id),
  tanggal_kedatangan DATE NOT NULL,
  jam_kedatangan     TIME NOT NULL,
  umur               VARCHAR(20) CHECK (umur ~ '^[0-9]+ (bulan|tahun)$'),
  umur_bulan         INTEGER CHECK (umur_bulan > 0),
  notes              VARCHAR(200),
  status_booking     VARCHAR(12) NOT NULL DEFAULT 'menunggu'
                     CHECK (status_booking IN ('menunggu','dikonfirmasi','selesai','dibatalkan')),
  saluran            VARCHAR(20) NOT NULL
                     CHECK (saluran IN ('chatbot_whatsapp','chatbot_web','admin_whatsapp',
                                        'datang_langsung','form_website')),
  dibuat_oleh        BIGINT REFERENCES pengguna(id),
  dibuat_pada        TIMESTAMPTZ NOT NULL DEFAULT now(),
  diperbarui_pada    TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((umur IS NULL) = (umur_bulan IS NULL))
);

CREATE INDEX idx_booking_waktu   ON booking (tanggal_kedatangan, jam_kedatangan);
CREATE INDEX idx_booking_pemilik ON booking (pemilik_id);
CREATE UNIQUE INDEX uq_booking_hewan_waktu
  ON booking (hewan_id, tanggal_kedatangan, jam_kedatangan)
  WHERE status_booking <> 'dibatalkan';

-- ---------- Barang, tagihan, pembayaran ----------
CREATE TABLE barang (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nama        VARCHAR(100) NOT NULL,
  jenis       VARCHAR(10)  NOT NULL CHECK (jenis IN ('obat','alat','makanan')),
  harga       BIGINT       NOT NULL CHECK (harga >= 0),
  aktif       BOOLEAN      NOT NULL DEFAULT TRUE,
  dibuat_pada TIMESTAMPTZ  NOT NULL DEFAULT now(),
  UNIQUE (nama, jenis)
);

CREATE SEQUENCE urutan_tagihan START 1;

CREATE TABLE tagihan (
  no_tagihan      VARCHAR(20) PRIMARY KEY
                  DEFAULT ('TGH-' || lpad(nextval('urutan_tagihan')::text, 4, '0')),
  booking_id      VARCHAR(20) REFERENCES booking(booking_id),
  pemilik_id      BIGINT      NOT NULL REFERENCES pemilik(id),
  hewan_id        BIGINT      NOT NULL REFERENCES hewan(id),
  dokter_id       SMALLINT    REFERENCES dokter(id),
  total           BIGINT      NOT NULL DEFAULT 0 CHECK (total >= 0),
  status_tagihan  VARCHAR(20) NOT NULL DEFAULT 'menunggu_pembayaran'
                  CHECK (status_tagihan IN ('menunggu_pembayaran','deposit','sudah_dibayar')),
  tanggal_tagihan DATE        NOT NULL DEFAULT CURRENT_DATE,
  dibayar_pada    TIMESTAMPTZ,
  dibuat_oleh     BIGINT      REFERENCES pengguna(id),
  dibuat_pada     TIMESTAMPTZ NOT NULL DEFAULT now(),
  diperbarui_pada TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_tagihan_booking ON tagihan (booking_id);
CREATE INDEX idx_tagihan_dokter  ON tagihan (dokter_id);
CREATE INDEX idx_tagihan_status  ON tagihan (status_tagihan);
CREATE INDEX idx_tagihan_tanggal ON tagihan (tanggal_tagihan);

CREATE TABLE tagihan_item (
  id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  no_tagihan   VARCHAR(20) NOT NULL REFERENCES tagihan(no_tagihan) ON DELETE CASCADE,
  tipe         VARCHAR(10) NOT NULL CHECK (tipe IN ('layanan','obat','alat','makanan')),
  layanan_id   SMALLINT REFERENCES layanan(id),
  barang_id    INTEGER  REFERENCES barang(id),
  karyawan_id  SMALLINT REFERENCES karyawan(id),
  nama_item    VARCHAR(100) NOT NULL,
  jumlah       INTEGER NOT NULL DEFAULT 1 CHECK (jumlah > 0),
  harga_satuan BIGINT  NOT NULL CHECK (harga_satuan >= 0),
  diskon       BIGINT  NOT NULL DEFAULT 0 CHECK (diskon >= 0),
  subtotal     BIGINT GENERATED ALWAYS AS (jumlah * harga_satuan) STORED,
  CHECK (
    (tipe = 'layanan' AND layanan_id IS NOT NULL AND barang_id IS NULL)
    OR
    (tipe IN ('obat','alat','makanan') AND barang_id IS NOT NULL AND layanan_id IS NULL)
  )
);

CREATE INDEX idx_tagihan_item_karyawan ON tagihan_item (karyawan_id);
CREATE INDEX idx_tagihan_item_tagihan  ON tagihan_item (no_tagihan);

CREATE TABLE pembayaran (
  id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  no_tagihan   VARCHAR(20) NOT NULL REFERENCES tagihan(no_tagihan) ON DELETE CASCADE,
  jumlah       BIGINT      NOT NULL CHECK (jumlah > 0),
  jenis        VARCHAR(10) NOT NULL CHECK (jenis IN ('deposit','pelunasan')),
  metode       VARCHAR(30),
  dicatat_oleh BIGINT      REFERENCES pengguna(id),
  dibayar_pada TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_pembayaran_tagihan ON pembayaran (no_tagihan);

-- ---------- Rekam medis ----------
CREATE SEQUENCE urutan_rekam_medis START 1;

CREATE TABLE rekam_medis (
  no_rm           VARCHAR(20) PRIMARY KEY
                  DEFAULT ('RM-' || lpad(nextval('urutan_rekam_medis')::text, 4, '0')),
  hewan_id        BIGINT      NOT NULL REFERENCES hewan(id),
  booking_id      VARCHAR(20) REFERENCES booking(booking_id),
  dokter_id       SMALLINT    REFERENCES dokter(id),
  no_tagihan      VARCHAR(20) REFERENCES tagihan(no_tagihan),   -- kolom "Invoice" di dashboard
  tanggal         DATE        NOT NULL DEFAULT ((now() AT TIME ZONE 'Asia/Jakarta')::date),
  diagnosa        TEXT        NOT NULL CHECK (char_length(diagnosa) BETWEEN 1 AND 2000),
  perawatan       TEXT        NOT NULL CHECK (char_length(perawatan) BETWEEN 1 AND 2000),
  final           BOOLEAN     NOT NULL DEFAULT FALSE,           -- kunci: final tidak bisa diubah
  difinalkan_pada TIMESTAMPTZ,
  difinalkan_oleh BIGINT      REFERENCES pengguna(id),
  dibuat_oleh     BIGINT      REFERENCES pengguna(id),
  dibuat_pada     TIMESTAMPTZ NOT NULL DEFAULT now(),
  diperbarui_pada TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_rekam_medis_hewan   ON rekam_medis (hewan_id);
CREATE INDEX idx_rekam_medis_tanggal ON rekam_medis (tanggal DESC);

-- ---------- Gaji ----------
-- Jam lembur per karyawan per hari
CREATE TABLE lembur (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  karyawan_id SMALLINT     NOT NULL REFERENCES karyawan(id),
  tanggal     DATE         NOT NULL,
  jam         NUMERIC(4,1) NOT NULL CHECK (jam > 0 AND jam <= 24),
  dibuat_oleh BIGINT       REFERENCES pengguna(id),
  dibuat_pada TIMESTAMPTZ  NOT NULL DEFAULT now(),
  UNIQUE (karyawan_id, tanggal)
);
CREATE INDEX idx_lembur_tanggal ON lembur (tanggal);

-- Jumlah rating Google Maps per karyawan per bulan (periode = tanggal 1 bulan itu)
CREATE TABLE rating_gmaps (
  karyawan_id SMALLINT NOT NULL REFERENCES karyawan(id),
  periode     DATE     NOT NULL CHECK (EXTRACT(DAY FROM periode) = 1),
  jumlah      INTEGER  NOT NULL DEFAULT 0 CHECK (jumlah >= 0),
  PRIMARY KEY (karyawan_id, periode)
);

-- Snapshot gaji dan pendapatan per bulan setelah difinalisasi
CREATE TABLE finalisasi_gaji (
  periode         DATE PRIMARY KEY CHECK (EXTRACT(DAY FROM periode) = 1),
  difinalkan_oleh BIGINT REFERENCES pengguna(id),
  difinalkan_pada TIMESTAMPTZ NOT NULL DEFAULT now(),
  pendapatan      NUMERIC(14,0) NOT NULL DEFAULT 0,
  data            JSONB NOT NULL
);

-- ---------- Chat dan chatbot ----------
-- room_id ditentukan AE (nomor WhatsApp / remoteJid)
CREATE TABLE percakapan (
  room_id             VARCHAR(100) PRIMARY KEY,
  nama_kontak         VARCHAR(100),
  saluran             VARCHAR(20) NOT NULL DEFAULT 'whatsapp'
                      CHECK (saluran IN ('whatsapp','web')),
  chatbot_aktif       BOOLEAN NOT NULL DEFAULT TRUE,
  pesan_terakhir_pada TIMESTAMPTZ NOT NULL DEFAULT now(),
  dibuat_pada         TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- intent*: hasil klasifikasi AE-1 untuk pesan pelanggan. NULL kalau pesan bukan dari
-- pelanggan atau AE-1 sedang tidak tersedia.
-- pengguna_id: staf yang mengirim pesan (untuk pengirim 'admin').
CREATE TABLE pesan (
  id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  room_id         VARCHAR(100) NOT NULL REFERENCES percakapan(room_id) ON DELETE CASCADE,
  pengirim        VARCHAR(10) NOT NULL CHECK (pengirim IN ('pelanggan','chatbot','admin')),
  pengguna_id     BIGINT REFERENCES pengguna(id),
  jenis           VARCHAR(10) NOT NULL DEFAULT 'teks' CHECK (jenis IN ('teks','gambar')),
  isi             TEXT CHECK (char_length(isi) <= 4000),
  path_media      VARCHAR(300),
  analisis_gambar TEXT CHECK (char_length(analisis_gambar) <= 4000),
  intent          VARCHAR(30),
  intent_skor     NUMERIC(6,3),
  intent_diterima BOOLEAN,
  dibuat_pada     TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (isi IS NOT NULL OR path_media IS NOT NULL)
);

CREATE INDEX idx_pesan_room ON pesan (room_id, id DESC);
CREATE INDEX idx_percakapan_terakhir ON percakapan (pesan_terakhir_pada DESC);

-- Progres booking yang disimpan per room.
-- data berisi isian yang sudah terkumpul (nama_owner, nama_hewan, ...);
-- daftar field yang belum lengkap tidak disimpan, tapi dihitung dari data.
CREATE TABLE sesi_percakapan (
  id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  room_id           VARCHAR(100) NOT NULL REFERENCES percakapan(room_id) ON DELETE CASCADE,
  status            VARCHAR(12)  NOT NULL DEFAULT 'aktif'
                    CHECK (status IN ('aktif','selesai','dibatalkan','kedaluwarsa')),
  tahap             VARCHAR(30)  NOT NULL DEFAULT 'mengumpulkan_data',
  tahap_sebelumnya  VARCHAR(30),
  field_ditanya     VARCHAR(30),
  data              JSONB        NOT NULL DEFAULT '{}'
                    CHECK (jsonb_typeof(data) = 'object'),
  booking_id        VARCHAR(20)  REFERENCES booking(booking_id),
  dibuat_pada       TIMESTAMPTZ  NOT NULL DEFAULT now(),
  diperbarui_pada   TIMESTAMPTZ  NOT NULL DEFAULT now(),
  kedaluwarsa_pada  TIMESTAMPTZ  NOT NULL DEFAULT (now() + interval '24 hours')
);

-- Satu room hanya boleh punya satu sesi aktif; sesi lama yang sudah selesai,
-- dibatalkan, atau kedaluwarsa tetap disimpan sebagai riwayat
CREATE UNIQUE INDEX uq_sesi_aktif_per_room
  ON sesi_percakapan (room_id) WHERE status = 'aktif';
CREATE INDEX idx_sesi_kedaluwarsa
  ON sesi_percakapan (kedaluwarsa_pada) WHERE status = 'aktif';

-- ============================================================
-- DATA AWAL
-- ============================================================

-- Kategori sistem: dipakai perhitungan gaji (config/skemaGaji.js), tidak bisa dihapus
INSERT INTO kategori_layanan (kode, nama, sistem) VALUES
  ('grooming',   'Grooming',   TRUE),
  ('cukur',      'Cukur',      TRUE),
  ('rawat_inap', 'Rawat Inap', TRUE),
  ('operasi',    'Operasi',    TRUE);

-- Layanan (placeholder). Harga diisi belakangan lewat PATCH /api/layanan/:id;
-- selama harga kosong, layanan belum bisa dimasukkan ke tagihan.
INSERT INTO layanan (kode, nama, jalur, aktif, kategori_id)
SELECT v.kode, v.nama, v.jalur, v.aktif, k.id
  FROM (VALUES
    ('pemeriksaan_pengobatan', 'Pemeriksaan & Pengobatan', 'medis',    TRUE,  NULL),
    ('vaksinasi',              'Vaksinasi',                'medis',    TRUE,  NULL),
    ('sterilisasi',            'Sterilisasi',              'medis',    TRUE,  NULL),
    ('operasi',                'Operasi Mayor & Minor',    'medis',    TRUE,  'operasi'),
    ('grooming',               'Grooming',                 'grooming', TRUE,  'grooming'),
    ('rawat_inap',             'Rawat Inap',               NULL,       TRUE,  'rawat_inap'),
    ('pet_hotel',              'Pet Hotel',                NULL,       TRUE,  NULL),
    ('house_call',             'House Call',               NULL,       TRUE,  NULL),
    ('antar_jemput',           'Antar Jemput',             NULL,       TRUE,  NULL),
    ('cek_laboratorium',       'Cek Laboratorium',         NULL,       FALSE, NULL),
    ('dental_scaling',         'Dental Scaling',           NULL,       FALSE, NULL),
    ('cukur',                  'Cukur',                    'grooming', TRUE,  'cukur')
  ) AS v(kode, nama, jalur, aktif, kategori_kode)
  LEFT JOIN kategori_layanan k ON k.kode = v.kategori_kode;

INSERT INTO dokter (nama) VALUES ('drh. Indra Permana'), ('drh. Syaiful Islam Tzar M. Yahya');

-- ============================================================
-- seed_harga_layanan.sql
-- Isi tabel harga_layanan dari clover_vet_services.json
-- (last_reviewed 2026-11-23). Jalankan SETELAH schema.sql, cukup sekali
-- (tabel tidak punya UNIQUE, jadi dijalankan dua kali akan menggandakan data).
-- ============================================================

BEGIN;

-- ---------- Konsultasi dan pemeriksaan ----------
INSERT INTO harga_layanan (kategori, nama, spesies, harga, harga_normal, satuan, keterangan_promo, catatan, status) VALUES
('konsultasi_dan_pemeriksaan', 'Konsultasi dan pemeriksaan dokter', '{kucing,anjing,lainnya}', 55000, 110000, 'per kunjungan',
 'Diskon 50%. Diskon jasa dokter berlaku selama 3 bulan pertama sesuai ketentuan promo website.',
 'Pemeriksaan langsung dan konsultasi dengan dokter hewan. Admin perlu memastikan masa promo masih berlaku.', 'aktif'),
('konsultasi_dan_pemeriksaan', 'Jasa dokter kontrol', '{kucing,anjing,lainnya}', 70000, NULL, 'per kunjungan',
 NULL, 'Biaya jasa dokter untuk kontrol.', 'aktif');

-- ---------- Vaksinasi ----------
INSERT INTO harga_layanan (kategori, nama, spesies, harga, harga_normal, satuan, keterangan_promo, catatan, status) VALUES
('vaksinasi', 'Felocell 3 (Vaksin F3)',      '{kucing}', 235000, NULL, 'per vaksinasi', NULL, NULL, 'aktif'),
('vaksinasi', 'Felocell 4 (Vaksin F4)',      '{kucing}', 265000, NULL, 'per vaksinasi', NULL, NULL, 'aktif'),
('vaksinasi', 'Vaksin Rabies',               '{kucing}', 125000, NULL, 'per vaksinasi', NULL, NULL, 'aktif'),
('vaksinasi', 'Felocell 3 + Rabies',         '{kucing}', 335000, NULL, 'per vaksinasi', NULL, NULL, 'aktif'),
('vaksinasi', 'Felocell 4 + Rabies',         '{kucing}', 365000, NULL, 'per vaksinasi', NULL, NULL, 'aktif'),
('vaksinasi', 'Vanguard 5L',                 '{anjing}', 325000, NULL, 'per vaksinasi', NULL, NULL, 'aktif'),
('vaksinasi', 'Vanguard 5L4CV',              '{anjing}', 395000, NULL, 'per vaksinasi', NULL, NULL, 'aktif'),
('vaksinasi', 'Vaksin Rabies',               '{anjing}', 125000, NULL, 'per vaksinasi', NULL, NULL, 'aktif'),
('vaksinasi', 'Vanguard 5L + Rabies',        '{anjing}', 425000, NULL, 'per vaksinasi', NULL, NULL, 'aktif'),
('vaksinasi', 'Vanguard 5L4CV + Rabies',     '{anjing}', 495000, NULL, 'per vaksinasi', NULL, NULL, 'aktif');

-- ---------- Sterilisasi (harga = harga promo, harga_normal = harga sebelum promo) ----------
INSERT INTO harga_layanan (kategori, nama, spesies, harga, harga_normal, satuan, keterangan_promo, catatan, status) VALUES
('sterilisasi', 'Steril kucing jantan', '{kucing}', 210000, 600000, NULL,
 'Diskon 65%. Promo website untuk 20 pendaftar pertama dan berakhir setelah kuota terpenuhi. Syarat dan ketentuan berlaku; konfirmasi ke admin.', NULL, 'aktif'),
('sterilisasi', 'Steril kucing betina', '{kucing}', 315000, 900000, NULL,
 'Diskon 65%. Promo website untuk 20 pendaftar pertama dan berakhir setelah kuota terpenuhi. Syarat dan ketentuan berlaku; konfirmasi ke admin.', NULL, 'aktif'),
('sterilisasi', 'Steril anjing jantan small breed (<5 kg)', '{anjing}', 570000, 950000, NULL,
 'Diskon 40%. Promo website untuk 20 pendaftar pertama dan berakhir setelah kuota terpenuhi. Syarat dan ketentuan berlaku; konfirmasi ke admin.', NULL, 'aktif'),
('sterilisasi', 'Steril anjing betina small breed (<5 kg)', '{anjing}', 900000, 1500000, NULL,
 'Diskon 40%. Promo website untuk 20 pendaftar pertama dan berakhir setelah kuota terpenuhi. Syarat dan ketentuan berlaku; konfirmasi ke admin.', NULL, 'aktif'),
('sterilisasi', 'Steril anjing jantan medium breed (5–12 kg)', '{anjing}', 810000, 1350000, NULL,
 'Diskon 40%. Promo website untuk 20 pendaftar pertama dan berakhir setelah kuota terpenuhi. Syarat dan ketentuan berlaku; konfirmasi ke admin.',
 'Gunakan batas berat website (5–12 kg), jangan campur dengan batas katalog (5–10 kg).', 'aktif'),
('sterilisasi', 'Steril anjing betina medium breed (5–12 kg)', '{anjing}', 1200000, 2000000, NULL,
 'Diskon 40%. Promo website untuk 20 pendaftar pertama dan berakhir setelah kuota terpenuhi. Syarat dan ketentuan berlaku; konfirmasi ke admin.',
 'Gunakan batas berat website (5–12 kg), jangan campur dengan batas katalog (5–10 kg).', 'aktif'),
('sterilisasi', 'Steril anjing jantan large breed (>12 kg)', '{anjing}', 1170000, 1950000, NULL,
 'Diskon 40%. Promo website untuk 20 pendaftar pertama dan berakhir setelah kuota terpenuhi. Syarat dan ketentuan berlaku; konfirmasi ke admin.', NULL, 'aktif'),
('sterilisasi', 'Steril anjing betina large breed (>12 kg)', '{anjing}', NULL, NULL, NULL,
 NULL, 'Harga tidak tercantum pada website maupun katalog. Arahkan pemilik untuk menghubungi admin.', 'perlu_konfirmasi');

-- ---------- Grooming ----------
INSERT INTO harga_layanan (kategori, nama, spesies, harga, harga_normal, satuan, keterangan_promo, catatan, status) VALUES
('grooming', 'Grooming kucing sehat',      '{kucing}', 55000, NULL, 'per grooming', NULL, 'Gratis vitamin untuk pasien grooming.', 'aktif'),
('grooming', 'Grooming kucing kutu',       '{kucing}', 75000, NULL, 'per grooming', NULL, 'Gratis vitamin untuk pasien grooming.', 'aktif'),
('grooming', 'Grooming kucing jamur',      '{kucing}', 75000, NULL, 'per grooming', NULL, 'Gratis vitamin untuk pasien grooming.', 'aktif'),
('grooming', 'Grooming kucing kombinasi',  '{kucing}', 90000, NULL, 'per grooming', NULL, 'Gratis vitamin untuk pasien grooming.', 'aktif'),
('grooming', 'Grooming anjing sehat small breed (<5 kg)',        '{anjing}',  80000, NULL, 'per grooming', NULL, 'Gratis vitamin untuk pasien grooming.', 'aktif'),
('grooming', 'Grooming anjing kutu small breed (<5 kg)',         '{anjing}',  95000, NULL, 'per grooming', NULL, 'Gratis vitamin untuk pasien grooming.', 'aktif'),
('grooming', 'Grooming anjing jamur small breed (<5 kg)',        '{anjing}',  95000, NULL, 'per grooming', NULL, 'Gratis vitamin untuk pasien grooming.', 'aktif'),
('grooming', 'Grooming anjing kombinasi small breed (<5 kg)',    '{anjing}', 110000, NULL, 'per grooming', NULL, 'Gratis vitamin untuk pasien grooming.', 'aktif'),
('grooming', 'Grooming anjing sehat medium breed (5–10 kg)',     '{anjing}', 150000, NULL, 'per grooming', NULL, 'Gratis vitamin untuk pasien grooming.', 'aktif'),
('grooming', 'Grooming anjing kutu medium breed (5–10 kg)',      '{anjing}', 175000, NULL, 'per grooming', NULL, 'Gratis vitamin untuk pasien grooming.', 'aktif'),
('grooming', 'Grooming anjing jamur medium breed (5–10 kg)',     '{anjing}', 175000, NULL, 'per grooming', NULL, 'Gratis vitamin untuk pasien grooming.', 'aktif'),
('grooming', 'Grooming anjing kombinasi medium breed (5–10 kg)', '{anjing}', 200000, NULL, 'per grooming', NULL, 'Gratis vitamin untuk pasien grooming.', 'aktif');

-- ---------- Grooming tambahan (anjing) ----------
INSERT INTO harga_layanan (kategori, nama, spesies, harga, harga_normal, satuan, keterangan_promo, catatan, status) VALUES
('grooming_tambahan', 'Gosok gigi',   '{anjing}', 20000, NULL, NULL, NULL, NULL, 'aktif'),
('grooming_tambahan', 'Lion Cut',     '{anjing}', 95000, NULL, NULL, NULL, NULL, 'aktif'),
('grooming_tambahan', 'Cukur gimbal', '{anjing}', 55000, NULL, NULL, NULL, NULL, 'aktif'),
('grooming_tambahan', 'Cukur rapih',  '{anjing}', 88000, NULL, NULL, NULL, NULL, 'aktif');

-- ---------- Pet hotel (harga website; harga katalog sengaja tidak dipakai) ----------
INSERT INTO harga_layanan (kategori, nama, spesies, harga, harga_normal, satuan, keterangan_promo, catatan, status) VALUES
('pet_hotel', 'Pet hotel kucing termasuk dry food',        '{kucing}', 65000, NULL, 'per malam', NULL, 'Tanyakan ketersediaan kandang dan ketentuan menginap kepada admin.', 'aktif'),
('pet_hotel', 'Pet hotel kucing membawa pakan sendiri',    '{kucing}', 55000, NULL, 'per malam', NULL, 'Tanyakan ketersediaan kandang dan ketentuan menginap kepada admin.', 'aktif'),
('pet_hotel', 'Pet hotel anjing small breed',              '{anjing}', 95000, NULL, 'per malam', NULL, 'Tanyakan ketersediaan kandang dan ketentuan menginap kepada admin.', 'aktif'),
('pet_hotel', 'Pet hotel anjing medium breed',             '{anjing}', 135000, NULL, 'per malam', NULL, 'Tanyakan ketersediaan kandang dan ketentuan menginap kepada admin.', 'aktif'),
('pet_hotel', 'Pet hotel anjing large breed',              '{anjing}', 175000, NULL, 'per malam', NULL, 'Tanyakan ketersediaan kandang dan ketentuan menginap kepada admin.', 'aktif');

-- ---------- Rawat inap ----------
INSERT INTO harga_layanan (kategori, nama, spesies, harga, harga_normal, satuan, keterangan_promo, catatan, status) VALUES
('rawat_inap', 'Rawat inap kucing non-infeksius', '{kucing}', 65000, NULL, 'per malam', NULL, 'Konfirmasi ketersediaan kandang dan ketentuan rawat inap kepada admin.', 'aktif'),
('rawat_inap', 'Rawat inap kucing infeksius',     '{kucing}', 95000, NULL, 'per malam', NULL, 'Konfirmasi ketersediaan kandang dan ketentuan rawat inap kepada admin.', 'aktif'),
('rawat_inap', 'Rawat inap kucing observasi',     '{kucing}', 65000, NULL, 'per malam', NULL, 'Konfirmasi ketersediaan kandang dan ketentuan rawat inap kepada admin.', 'aktif'),
('rawat_inap', 'Rawat inap anjing non-infeksius', '{anjing}', 95000, NULL, 'per malam', NULL, 'Konfirmasi ketersediaan kandang dan ketentuan rawat inap kepada admin.', 'aktif'),
('rawat_inap', 'Rawat inap anjing infeksius',     '{anjing}', 100000, NULL, 'per malam', NULL, 'Konfirmasi ketersediaan kandang dan ketentuan rawat inap kepada admin.', 'aktif'),
('rawat_inap', 'Rawat inap anjing observasi',     '{anjing}', 60000, NULL, 'per malam', NULL, 'Konfirmasi ketersediaan kandang dan ketentuan rawat inap kepada admin.', 'aktif');

-- ---------- Home visit ----------
INSERT INTO harga_layanan (kategori, nama, spesies, harga, harga_normal, satuan, keterangan_promo, catatan, status) VALUES
('home_visit', 'Biaya kunjungan dokter ke rumah (<3 km)',   '{kucing,anjing,lainnya}',  50000, NULL, 'per kunjungan', NULL, 'Biaya pemeriksaan dan obat ditanyakan terpisah kepada admin.', 'aktif'),
('home_visit', 'Biaya kunjungan dokter ke rumah (3–5 km)',  '{kucing,anjing,lainnya}', 100000, NULL, 'per kunjungan', NULL, 'Biaya pemeriksaan dan obat ditanyakan terpisah kepada admin.', 'aktif'),
('home_visit', 'Biaya kunjungan dokter ke rumah (5–10 km)', '{kucing,anjing,lainnya}', 150000, NULL, 'per kunjungan', NULL, 'Biaya pemeriksaan dan obat ditanyakan terpisah kepada admin.', 'aktif'),
('home_visit', 'Biaya kunjungan dokter ke rumah (10–15 km)','{kucing,anjing,lainnya}', 200000, NULL, 'per kunjungan', NULL, 'Biaya pemeriksaan dan obat ditanyakan terpisah kepada admin.', 'aktif'),
('home_visit', 'Biaya kunjungan dokter ke rumah (15–20 km)','{kucing,anjing,lainnya}', 250000, NULL, 'per kunjungan', NULL, 'Biaya pemeriksaan dan obat ditanyakan terpisah kepada admin.', 'aktif'),
('home_visit', 'Biaya kunjungan dokter ke rumah (20–25 km)','{kucing,anjing,lainnya}', 300000, NULL, 'per kunjungan', NULL, 'Biaya pemeriksaan dan obat ditanyakan terpisah kepada admin.', 'aktif'),
('home_visit', 'Biaya kunjungan dokter ke rumah (25–30 km)','{kucing,anjing,lainnya}', 350000, NULL, 'per kunjungan', NULL, 'Biaya pemeriksaan dan obat ditanyakan terpisah kepada admin.', 'aktif');

-- ---------- Antar-jemput ----------
INSERT INTO harga_layanan (kategori, nama, spesies, harga, harga_normal, satuan, keterangan_promo, catatan, status) VALUES
('antar_jemput', 'Antar-jemput hewan (<3 km)', '{kucing,anjing,lainnya}', 0, NULL, NULL, NULL,
 'Gratis. Hewan dijemput dan diantar kembali oleh tim klinik. Konfirmasi detail jarak dan biaya kepada admin.', 'aktif'),
('antar_jemput', 'Antar-jemput hewan (>3 km)', '{kucing,anjing,lainnya}', 15000, NULL, 'per km', NULL,
 'Tambahan Rp15.000 per km. Hewan dijemput dan diantar kembali oleh tim klinik. Konfirmasi detail jarak dan biaya kepada admin.', 'aktif');

-- ---------- Tindakan poli ----------
INSERT INTO harga_layanan (kategori, nama, spesies, harga, harga_normal, satuan, keterangan_promo, catatan, status) VALUES
('tindakan_poli', 'Tindakan Infus IV', '{kucing,anjing,lainnya}', NULL, NULL, NULL, NULL,
 'Di katalog tertulis "Rp150.0000", kemungkinan salah ketik. Konfirmasi apakah harga yang benar Rp150.000. Jenis tindakan dan kecocokannya ditentukan dokter setelah pemeriksaan.', 'perlu_konfirmasi'),
('tindakan_poli', 'Tindakan Infus SC',                '{kucing,anjing,lainnya}',  50000, NULL, NULL, NULL, 'Jenis tindakan dan kecocokannya ditentukan dokter setelah pemeriksaan.', 'aktif'),
('tindakan_poli', 'Infus tambahan per botol',         '{kucing,anjing,lainnya}',  35000, NULL, NULL, NULL, 'Jenis tindakan dan kecocokannya ditentukan dokter setelah pemeriksaan.', 'aktif'),
('tindakan_poli', 'Nebulizer per sesi (15 menit)',    '{kucing,anjing,lainnya}', 100000, NULL, NULL, NULL, 'Jenis tindakan dan kecocokannya ditentukan dokter setelah pemeriksaan.', 'aktif'),
('tindakan_poli', 'Oksigenasi per sesi (15 menit)',   '{kucing,anjing,lainnya}', 120000, NULL, NULL, NULL, 'Jenis tindakan dan kecocokannya ditentukan dokter setelah pemeriksaan.', 'aktif');

-- ---------- Laboratorium ----------
INSERT INTO harga_layanan (kategori, nama, spesies, harga, harga_normal, satuan, keterangan_promo, catatan, status) VALUES
('laboratorium', 'Pemeriksaan lab telinga',                  '{kucing,anjing,lainnya}',   75000, NULL, NULL, NULL, 'Pastikan ketersediaan dan kecocokan pemeriksaan kepada dokter/admin.', 'aktif'),
('laboratorium', 'Pemeriksaan lab kulit',                    '{kucing,anjing,lainnya}',   25000, NULL, NULL, NULL, 'Pastikan ketersediaan dan kecocokan pemeriksaan kepada dokter/admin.', 'aktif'),
('laboratorium', 'Pemeriksaan ulas darah',                   '{kucing,anjing,lainnya}',  125000, NULL, NULL, NULL, 'Pastikan ketersediaan dan kecocokan pemeriksaan kepada dokter/admin.', 'aktif'),
('laboratorium', 'Pemeriksaan pewarnaan sampel (sitologi)',  '{kucing,anjing,lainnya}',  125000, NULL, NULL, NULL, 'Pastikan ketersediaan dan kecocokan pemeriksaan kepada dokter/admin.', 'aktif'),
('laboratorium', 'Pemeriksaan lab urine',                    '{kucing,anjing,lainnya}',  100000, NULL, NULL, NULL, 'Pastikan ketersediaan dan kecocokan pemeriksaan kepada dokter/admin.', 'aktif'),
('laboratorium', 'Test Kit CPV',                             '{kucing,anjing,lainnya}',  300000, NULL, NULL, NULL, 'Pastikan ketersediaan dan kecocokan pemeriksaan kepada dokter/admin.', 'aktif'),
('laboratorium', 'Test Kit Tri combo',                       '{kucing,anjing,lainnya}',  375000, NULL, NULL, NULL, 'Pastikan ketersediaan dan kecocokan pemeriksaan kepada dokter/admin.', 'aktif'),
('laboratorium', 'Test Kit FPV',                             '{kucing,anjing,lainnya}',  295000, NULL, NULL, NULL, 'Pastikan ketersediaan dan kecocokan pemeriksaan kepada dokter/admin.', 'aktif'),
('laboratorium', 'Test Kit Toxo',                            '{kucing,anjing,lainnya}',  300000, NULL, NULL, NULL, 'Pastikan ketersediaan dan kecocokan pemeriksaan kepada dokter/admin.', 'aktif'),
('laboratorium', 'Hematologi darah',                         '{kucing,anjing,lainnya}',  275000, NULL, NULL, NULL, 'Pastikan ketersediaan dan kecocokan pemeriksaan kepada dokter/admin.', 'aktif'),
('laboratorium', 'Kimia darah',                              '{kucing,anjing,lainnya}',  700000, NULL, NULL, NULL, 'Pastikan ketersediaan dan kecocokan pemeriksaan kepada dokter/admin.', 'aktif'),
('laboratorium', 'Cek darah lengkap',                        '{kucing,anjing,lainnya}',  850000, NULL, NULL, NULL, 'Pastikan ketersediaan dan kecocokan pemeriksaan kepada dokter/admin.', 'aktif'),
('laboratorium', 'USG',                                      '{kucing,anjing,lainnya}',  300000, NULL, NULL, NULL, 'Pastikan ketersediaan dan kecocokan pemeriksaan kepada dokter/admin.', 'aktif'),
('laboratorium', 'Gula darah',                               '{kucing,anjing,lainnya}',  100000, NULL, NULL, NULL, 'Pastikan ketersediaan dan kecocokan pemeriksaan kepada dokter/admin.', 'aktif'),
('laboratorium', 'X-ray 2 view',                             '{kucing,anjing,lainnya}',  500000, NULL, NULL, NULL, 'Pastikan ketersediaan dan kecocokan pemeriksaan kepada dokter/admin.', 'aktif'),
('laboratorium', 'X-ray 4 view',                             '{kucing,anjing,lainnya}', 1000000, NULL, NULL, NULL, 'Pastikan ketersediaan dan kecocokan pemeriksaan kepada dokter/admin.', 'aktif');

-- ---------- Tindakan bedah (di luar steril dan kateter, yang sudah ada di kategori masing-masing) ----------
INSERT INTO harga_layanan (kategori, nama, spesies, harga, harga_normal, satuan, keterangan_promo, catatan, status) VALUES
('tindakan_bedah', 'Enukleasi kucing',      '{kucing}', 1000000, NULL, NULL, NULL, NULL, 'aktif'),
('tindakan_bedah', 'Enukleasi anjing <5 kg','{anjing}', 1500000, NULL, NULL, NULL, NULL, 'aktif'),
('tindakan_bedah', 'Pembersihan luka',      '{anjing}',  100000, NULL, NULL, NULL, NULL, 'aktif'),
('tindakan_bedah', 'Jahit luka',            '{anjing}',  350000, NULL, NULL, NULL, NULL, 'aktif');

-- ---------- Jasa pemasangan urin kateter (jasa, terpisah dari barang) ----------
INSERT INTO harga_layanan (kategori, nama, spesies, harga, harga_normal, satuan, keterangan_promo, catatan, status) VALUES
('pemasangan_urin_kateter', 'Jasa pemasangan urin kateter kucing', '{kucing}', 450000, NULL, 'per tindakan', NULL,
 'Biaya jasa pemasangan. Dibedakan dari harga barang kateter.', 'aktif'),
('pemasangan_urin_kateter', 'Jasa pemasangan urin kateter anjing', '{anjing}', 650000, NULL, 'per tindakan', NULL,
 'Biaya jasa pemasangan pada bagian tindakan poli. Dibedakan dari harga barang kateter. Katalog mencantumkan Rp650.000 (poli) dan Rp700.000 (bedah); konfirmasi nama tindakan dan tarif yang benar ke admin.', 'perlu_konfirmasi');

-- ---------- Barang kateter urin (barang, tidak termasuk jasa pemasangan) ----------
INSERT INTO harga_layanan (kategori, nama, spesies, harga, harga_normal, satuan, keterangan_promo, catatan, status) VALUES
('barang_kateter_urin', 'Kateter urin kucing (barang)', '{kucing}', 450000, NULL, 'per barang', NULL,
 'Harga barang kateter pada bagian tindakan bedah. Tidak termasuk jasa pemasangan.', 'aktif'),
('barang_kateter_urin', 'Kateter urin anjing (barang)', '{anjing}', 700000, NULL, 'per barang', NULL,
 'Harga barang kateter pada bagian tindakan bedah. Tidak termasuk jasa pemasangan. Katalog mencantumkan Rp650.000 (poli) dan Rp700.000 (bedah); konfirmasi nama tindakan dan tarif yang benar ke admin.', 'perlu_konfirmasi');

-- ---------- Layanan tanpa harga publik ----------
INSERT INTO harga_layanan (kategori, nama, spesies, harga, harga_normal, satuan, keterangan_promo, catatan, status) VALUES
('operasi_umum', 'Operasi umum', '{kucing,anjing,lainnya}', NULL, NULL, NULL, NULL,
 'Biaya operasi bergantung pada jenis tindakan dan kondisi hewan. Arahkan pemilik untuk konsultasi dengan dokter/admin.', 'perlu_konfirmasi');

COMMIT;