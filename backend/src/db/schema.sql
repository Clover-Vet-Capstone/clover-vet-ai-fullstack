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


INSERT INTO dokter (nama) VALUES ('DrH. Indra Permana'), ('DrH. Syaiful Islam Tzar M. Yahya');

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