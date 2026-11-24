CREATE TABLE pemilik (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nama_owner  VARCHAR(100) NOT NULL,
  no_hp       VARCHAR(15)  NOT NULL CHECK (no_hp ~ '^08[0-9]{9,11}$'),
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
  dibuat_pada   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (pemilik_id, nama_hewan, jenis_hewan)
);

CREATE TABLE layanan (
  id    SMALLINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kode  VARCHAR(30) NOT NULL UNIQUE,
  nama  VARCHAR(50) NOT NULL UNIQUE,
  jalur VARCHAR(10) CHECK (jalur IN ('medis','grooming')),  -- kosong = belum ditentukan
  aktif BOOLEAN NOT NULL DEFAULT TRUE,
  harga BIGINT CHECK (harga >= 0)
);

CREATE TABLE dokter (
  id    SMALLINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nama  VARCHAR(100) NOT NULL,
  aktif BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE pengguna (
  id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nama_pengguna   VARCHAR(50) NOT NULL UNIQUE,
  kata_sandi_hash TEXT NOT NULL,
  peran           VARCHAR(12) NOT NULL CHECK (peran IN ('admin','superadmin')),
  aktif           BOOLEAN NOT NULL DEFAULT TRUE,
  dibuat_pada     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE SEQUENCE urutan_booking_id START 1;

CREATE SEQUENCE urutan_tagihan START 1;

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

CREATE INDEX idx_booking_waktu ON booking (tanggal_kedatangan, jam_kedatangan);
CREATE INDEX idx_booking_pemilik ON booking (pemilik_id);
CREATE UNIQUE INDEX uq_booking_hewan_waktu
  ON booking (hewan_id, tanggal_kedatangan, jam_kedatangan)
  WHERE status_booking <> 'dibatalkan';


CREATE TABLE karyawan (
  id            SMALLINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nama          VARCHAR(100) NOT NULL,
  jabatan       VARCHAR(20)  NOT NULL
                CHECK (jabatan IN ('dokter','paramedis','groomer','frontliner', 'paramedis_groomer', 'finance_marketing', 'lainnya')),
  dokter_id     SMALLINT UNIQUE REFERENCES dokter(id),
  gaji_pokok    BIGINT       NOT NULL DEFAULT 0 CHECK (gaji_pokok >= 0),
  aktif         BOOLEAN      NOT NULL DEFAULT TRUE,
  dibuat_pada   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE barang (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nama        VARCHAR(100) NOT NULL,
  jenis       VARCHAR(10)  NOT NULL CHECK (jenis IN ('obat','alat','makanan')),
  harga       BIGINT       NOT NULL CHECK (harga >= 0),
  aktif       BOOLEAN      NOT NULL DEFAULT TRUE,
  dibuat_pada TIMESTAMPTZ  NOT NULL DEFAULT now(),
  UNIQUE (nama, jenis)
);

CREATE TABLE tagihan (
  no_tagihan      VARCHAR(20) PRIMARY KEY
                  DEFAULT ('TGH-' || lpad(nextval('urutan_tagihan')::text, 4, '0')),
  booking_id      VARCHAR(20) REFERENCES booking(booking_id),
  pemilik_id      BIGINT      NOT NULL REFERENCES pemilik(id),
  hewan_id        BIGINT      NOT NULL REFERENCES hewan(id),
  dokter_id       SMALLINT    REFERENCES dokter(id),
  total           BIGINT      NOT NULL DEFAULT 0 CHECK (total >= 0),
  status_tagihan  VARCHAR(20) NOT NULL DEFAULT 'menunggu_pembayaran'
                  CHECK (status_tagihan IN ('menunggu_pembayaran','sudah_dibayar')),
  tanggal_tagihan DATE        NOT NULL DEFAULT CURRENT_DATE,
  dibayar_pada    TIMESTAMPTZ,
  dibuat_oleh     BIGINT      REFERENCES pengguna(id),
  dibuat_pada     TIMESTAMPTZ NOT NULL DEFAULT now(),
  diperbarui_pada TIMESTAMPTZ NOT NULL DEFAULT now()
);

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
  subtotal     BIGINT GENERATED ALWAYS AS (jumlah * harga_satuan) STORED,
  CHECK (
    (tipe = 'layanan' AND layanan_id IS NOT NULL AND barang_id IS NULL)
    OR
    (tipe IN ('obat','alat','makanan') AND barang_id IS NOT NULL AND layanan_id IS NULL)
  )
);

CREATE INDEX idx_tagihan_item_karyawan ON tagihan_item (karyawan_id);
CREATE INDEX idx_tagihan_item_tagihan  ON tagihan_item (no_tagihan);

CREATE INDEX idx_tagihan_booking ON tagihan (booking_id);
CREATE INDEX idx_tagihan_dokter  ON tagihan (dokter_id);
CREATE INDEX idx_tagihan_status  ON tagihan (status_tagihan);
CREATE INDEX idx_tagihan_tanggal ON tagihan (tanggal_tagihan);

-- Data awal (placeholder)
INSERT INTO layanan (kode, nama, jalur, aktif) VALUES
  ('pemeriksaan_pengobatan', 'Pemeriksaan & Pengobatan', 'medis',    TRUE),
  ('vaksinasi',              'Vaksinasi',                'medis',    TRUE),
  ('sterilisasi',            'Sterilisasi',              'medis',    TRUE),
  ('operasi',                'Operasi Mayor & Minor',    'medis',    TRUE),
  ('grooming',               'Grooming',                 'grooming', TRUE),
  ('rawat_inap',             'Rawat Inap',               NULL,       TRUE),
  ('pet_hotel',              'Pet Hotel',                NULL,       TRUE),
  ('house_call',             'House Call',               NULL,       TRUE),
  ('antar_jemput',           'Antar Jemput',             NULL,       TRUE),
  ('cek_laboratorium',       'Cek Laboratorium',         NULL,       FALSE),
  ('dental_scaling',         'Dental Scaling',           NULL,       FALSE);

INSERT INTO dokter (nama) VALUES ('drh. Indra Permana'), ('drh. Syaiful Islam Tzar M. Yahya');

-- ============================================================
-- CHAT: riwayat percakapan dan toggle chatbot per room
-- Letakkan di AKHIR schema.sql. Di database yang sudah berjalan,
-- jalankan hanya blok ini sekali.
-- room_id ditentukan AE (nomor WhatsApp / remoteJid).
-- ============================================================
CREATE TABLE percakapan (
  room_id             VARCHAR(100) PRIMARY KEY,
  nama_kontak         VARCHAR(100),
  saluran             VARCHAR(20) NOT NULL DEFAULT 'whatsapp'
                      CHECK (saluran IN ('whatsapp','web')),
  chatbot_aktif       BOOLEAN NOT NULL DEFAULT TRUE,
  pesan_terakhir_pada TIMESTAMPTZ NOT NULL DEFAULT now(),
  dibuat_pada         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE pesan (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  room_id     VARCHAR(100) NOT NULL REFERENCES percakapan(room_id) ON DELETE CASCADE,
  pengirim    VARCHAR(10) NOT NULL CHECK (pengirim IN ('pelanggan','chatbot','admin')),
  jenis       VARCHAR(10) NOT NULL DEFAULT 'teks' CHECK (jenis IN ('teks','gambar')),
  isi         TEXT CHECK (char_length(isi) <= 4000),
  path_media  VARCHAR(300),
  dibuat_pada TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (isi IS NOT NULL OR path_media IS NOT NULL)
);

CREATE INDEX idx_pesan_room ON pesan (room_id, id DESC);
CREATE INDEX idx_percakapan_terakhir ON percakapan (pesan_terakhir_pada DESC);

-- ============================================================
-- GAJI + DASHBOARD: lembur, rating Google Maps, rekam medis
-- Letakkan di AKHIR schema.sql. Di database yang sudah berjalan, jalankan
-- hanya blok ini. Aman dijalankan ulang (semuanya IF NOT EXISTS).
-- ============================================================

-- Akun login yang milik seorang karyawan (dipakai untuk menghitung fee reservasi)
ALTER TABLE pengguna ADD COLUMN IF NOT EXISTS karyawan_id SMALLINT REFERENCES karyawan(id);

-- Jam lembur per karyawan per hari (satu baris per karyawan per tanggal)
CREATE TABLE IF NOT EXISTS lembur (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  karyawan_id SMALLINT     NOT NULL REFERENCES karyawan(id),
  tanggal     DATE         NOT NULL,
  jam         NUMERIC(4,1) NOT NULL CHECK (jam > 0 AND jam <= 24),
  dibuat_oleh BIGINT       REFERENCES pengguna(id),
  dibuat_pada TIMESTAMPTZ  NOT NULL DEFAULT now(),
  UNIQUE (karyawan_id, tanggal)
);
CREATE INDEX IF NOT EXISTS idx_lembur_tanggal ON lembur (tanggal);

-- Jumlah rating Google Maps per karyawan per bulan (periode = tanggal 1 bulan itu)
CREATE TABLE IF NOT EXISTS rating_gmaps (
  karyawan_id SMALLINT NOT NULL REFERENCES karyawan(id),
  periode     DATE     NOT NULL CHECK (EXTRACT(DAY FROM periode) = 1),
  jumlah      INTEGER  NOT NULL DEFAULT 0 CHECK (jumlah >= 0),
  PRIMARY KEY (karyawan_id, periode)
);

-- Layanan cukur dipakai di skema gaji (fee cukur dan pengurang omzet dokter).
-- Harga diisi belakangan; selama harga kosong, cukur belum bisa dimasukkan ke tagihan.
INSERT INTO layanan (kode, nama, jalur, aktif) VALUES ('cukur', 'Cukur', 'grooming', TRUE)
ON CONFLICT DO NOTHING;

-- Rekam medis (tab Rekam Medis: tambah, lihat, ubah; tanpa hapus)
CREATE SEQUENCE IF NOT EXISTS urutan_rekam_medis START 1;

CREATE TABLE IF NOT EXISTS rekam_medis (
  no_rm           VARCHAR(20) PRIMARY KEY
                  DEFAULT ('RM-' || lpad(nextval('urutan_rekam_medis')::text, 4, '0')),
  hewan_id        BIGINT      NOT NULL REFERENCES hewan(id),
  booking_id      VARCHAR(20) REFERENCES booking(booking_id),
  dokter_id       SMALLINT    REFERENCES dokter(id),
  no_tagihan      VARCHAR(20) REFERENCES tagihan(no_tagihan),   -- kolom "Invoice" di dashboard
  tanggal         DATE        NOT NULL DEFAULT ((now() AT TIME ZONE 'Asia/Jakarta')::date),
  diagnosa        TEXT        NOT NULL CHECK (char_length(diagnosa) BETWEEN 1 AND 2000),
  perawatan       TEXT        NOT NULL CHECK (char_length(perawatan) BETWEEN 1 AND 2000),
  dibuat_oleh     BIGINT      REFERENCES pengguna(id),
  dibuat_pada     TIMESTAMPTZ NOT NULL DEFAULT now(),
  diperbarui_pada TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_rekam_medis_hewan   ON rekam_medis (hewan_id);
CREATE INDEX IF NOT EXISTS idx_rekam_medis_tanggal ON rekam_medis (tanggal DESC);

-- ============================================================
-- GAMBAR: tempat hasil analisis foto pada baris pesan yang sama
-- Letakkan di AKHIR schema.sql (setelah blok migrasi_gaji_dashboard).
-- Di database yang sudah berjalan, jalankan hanya blok ini. Aman diulang.
-- ============================================================
ALTER TABLE pesan ADD COLUMN IF NOT EXISTS analisis_gambar TEXT
  CHECK (char_length(analisis_gambar) <= 4000);

-- ============================================================
-- INTENT: hasil klasifikasi AE-1 untuk pesan pelanggan
-- Letakkan di AKHIR schema.sql. Di database yang sudah berjalan,
-- jalankan hanya blok ini. Aman dijalankan ulang (IF NOT EXISTS).
-- Kosong (NULL) kalau pesan bukan dari pelanggan atau AE-1 sedang tidak tersedia.
-- ============================================================
ALTER TABLE pesan ADD COLUMN IF NOT EXISTS intent VARCHAR(30);
ALTER TABLE pesan ADD COLUMN IF NOT EXISTS intent_skor NUMERIC(6,3);
ALTER TABLE pesan ADD COLUMN IF NOT EXISTS intent_diterima BOOLEAN;

-- ============================================================
-- SESI PERCAKAPAN: progres booking yang disimpan per room
-- Letakkan di AKHIR schema.sql. Di database yang sudah berjalan,
-- jalankan hanya blok ini. Aman dijalankan ulang (IF NOT EXISTS).
-- data berisi isian booking yang sudah terkumpul (nama_owner, nama_hewan, ...).
-- Daftar field yang belum lengkap tidak disimpan, tapi dihitung dari data.
-- ============================================================
CREATE TABLE IF NOT EXISTS sesi_percakapan (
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
CREATE UNIQUE INDEX IF NOT EXISTS uq_sesi_aktif_per_room
  ON sesi_percakapan (room_id) WHERE status = 'aktif';

CREATE INDEX IF NOT EXISTS idx_sesi_kedaluwarsa
  ON sesi_percakapan (kedaluwarsa_pada) WHERE status = 'aktif';

-- ============================================================
-- REVISI PASIEN: email pemilik dan status steril hewan
-- ============================================================
ALTER TABLE pemilik ADD COLUMN IF NOT EXISTS email VARCHAR(100)
  CHECK (email IS NULL OR email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$');

ALTER TABLE hewan ADD COLUMN IF NOT EXISTS steril BOOLEAN NOT NULL DEFAULT FALSE;

-- ============================================================
-- REVISI LOGIN: peran pengguna
-- ============================================================
ALTER TABLE pengguna DROP CONSTRAINT IF EXISTS pengguna_peran_check;
ALTER TABLE pengguna ADD CONSTRAINT pengguna_peran_check
  CHECK (peran IN ('superadmin', 'dokter', 'admin', 'paramedis'));

-- ============================================================
-- REVISI LOGIN: finalisasi gaji dan keuangan per bulan
-- ============================================================
CREATE TABLE IF NOT EXISTS finalisasi_gaji (
  periode         DATE PRIMARY KEY CHECK (EXTRACT(DAY FROM periode) = 1),
  difinalkan_oleh BIGINT REFERENCES pengguna(id),
  difinalkan_pada TIMESTAMPTZ NOT NULL DEFAULT now(),
  pendapatan      NUMERIC(14,0) NOT NULL DEFAULT 0,
  data            JSONB NOT NULL
);

-- ============================================================
-- REVISI TAGIHAN: deposit, diskon, kunci final
-- ============================================================
ALTER TABLE tagihan DROP CONSTRAINT IF EXISTS tagihan_status_tagihan_check;
ALTER TABLE tagihan ADD CONSTRAINT tagihan_status_tagihan_check
  CHECK (status_tagihan IN ('menunggu_pembayaran', 'deposit', 'sudah_dibayar'));

ALTER TABLE tagihan_item ADD COLUMN IF NOT EXISTS diskon BIGINT NOT NULL DEFAULT 0 CHECK (diskon >= 0);

CREATE TABLE IF NOT EXISTS pembayaran (
  id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  no_tagihan   VARCHAR(20) NOT NULL REFERENCES tagihan(no_tagihan) ON DELETE CASCADE,
  jumlah       BIGINT      NOT NULL CHECK (jumlah > 0),
  jenis        VARCHAR(10) NOT NULL CHECK (jenis IN ('deposit', 'pelunasan')),
  metode       VARCHAR(30),
  dicatat_oleh BIGINT      REFERENCES pengguna(id),
  dibayar_pada TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_pembayaran_tagihan ON pembayaran (no_tagihan);

-- Tagihan lama yang sudah dibayar dianggap lunas
INSERT INTO pembayaran (no_tagihan, jumlah, jenis, dibayar_pada)
SELECT t.no_tagihan, t.total, 'pelunasan', COALESCE(t.dibayar_pada, now())
  FROM tagihan t
 WHERE t.status_tagihan = 'sudah_dibayar' AND t.total > 0
   AND NOT EXISTS (SELECT 1 FROM pembayaran p WHERE p.no_tagihan = t.no_tagihan);

-- ============================================================
-- REVISI REKAM MEDIS: kunci final
-- ============================================================
ALTER TABLE rekam_medis ADD COLUMN IF NOT EXISTS final BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE rekam_medis ADD COLUMN IF NOT EXISTS difinalkan_pada TIMESTAMPTZ;
ALTER TABLE rekam_medis ADD COLUMN IF NOT EXISTS difinalkan_oleh BIGINT REFERENCES pengguna(id);


-- ============================================================
-- REVISI CHAT: siapa staf yang mengirim pesan
-- ============================================================
ALTER TABLE pesan ADD COLUMN IF NOT EXISTS pengguna_id BIGINT REFERENCES pengguna(id);
