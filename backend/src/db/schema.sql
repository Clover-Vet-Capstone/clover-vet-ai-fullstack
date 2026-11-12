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
  aktif BOOLEAN NOT NULL DEFAULT TRUE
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