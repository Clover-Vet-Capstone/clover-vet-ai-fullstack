--
-- PostgreSQL database dump
--

\restrict bkvW95KidkychvzZhmXz9JxfLc2iS17NTUWVcdSQyDaTVnXFsWW0ntjJFhEMqD6

-- Dumped from database version 16.15
-- Dumped by pg_dump version 16.15

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: barang; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.barang (
    id integer NOT NULL,
    nama character varying(100) NOT NULL,
    jenis character varying(10) NOT NULL,
    harga bigint NOT NULL,
    aktif boolean DEFAULT true NOT NULL,
    dibuat_pada timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT barang_harga_check CHECK ((harga >= 0)),
    CONSTRAINT barang_jenis_check CHECK (((jenis)::text = ANY ((ARRAY['obat'::character varying, 'alat'::character varying])::text[])))
);


--
-- Name: barang_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.barang ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.barang_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: urutan_booking_id; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.urutan_booking_id
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: booking; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.booking (
    booking_id character varying(20) DEFAULT ('CVB-'::text || lpad((nextval('public.urutan_booking_id'::regclass))::text, 4, '0'::text)) NOT NULL,
    idempotency_key character varying(64),
    pemilik_id bigint NOT NULL,
    hewan_id bigint NOT NULL,
    layanan_id smallint NOT NULL,
    dokter_id smallint,
    tanggal_kedatangan date NOT NULL,
    jam_kedatangan time without time zone NOT NULL,
    umur character varying(20),
    umur_bulan integer,
    notes character varying(200),
    status_booking character varying(12) DEFAULT 'menunggu'::character varying NOT NULL,
    saluran character varying(20) NOT NULL,
    dibuat_oleh bigint,
    dibuat_pada timestamp with time zone DEFAULT now() NOT NULL,
    diperbarui_pada timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT booking_check CHECK (((umur IS NULL) = (umur_bulan IS NULL))),
    CONSTRAINT booking_saluran_check CHECK (((saluran)::text = ANY ((ARRAY['chatbot_whatsapp'::character varying, 'chatbot_web'::character varying, 'admin_whatsapp'::character varying, 'datang_langsung'::character varying, 'form_website'::character varying])::text[]))),
    CONSTRAINT booking_status_booking_check CHECK (((status_booking)::text = ANY ((ARRAY['menunggu'::character varying, 'dikonfirmasi'::character varying, 'selesai'::character varying, 'dibatalkan'::character varying])::text[]))),
    CONSTRAINT booking_umur_bulan_check CHECK ((umur_bulan > 0)),
    CONSTRAINT booking_umur_check CHECK (((umur)::text ~ '^[0-9]+ (bulan|tahun)$'::text))
);


--
-- Name: dokter; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.dokter (
    id smallint NOT NULL,
    nama character varying(100) NOT NULL,
    aktif boolean DEFAULT true NOT NULL
);


--
-- Name: dokter_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.dokter ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.dokter_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: hewan; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.hewan (
    id bigint NOT NULL,
    pemilik_id bigint NOT NULL,
    nama_hewan character varying(50) NOT NULL,
    jenis_hewan character varying(10) NOT NULL,
    ras_hewan character varying(50),
    jenis_kelamin character varying(10),
    warna_bulu character varying(50),
    dibuat_pada timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT hewan_jenis_hewan_check CHECK (((jenis_hewan)::text = ANY ((ARRAY['Kucing'::character varying, 'Anjing'::character varying, 'Kelinci'::character varying, 'Hamster'::character varying, 'Lainnya'::character varying])::text[]))),
    CONSTRAINT hewan_jenis_kelamin_check CHECK (((jenis_kelamin)::text = ANY ((ARRAY['Jantan'::character varying, 'Betina'::character varying])::text[])))
);


--
-- Name: hewan_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.hewan ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.hewan_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: karyawan; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.karyawan (
    id smallint NOT NULL,
    nama character varying(100) NOT NULL,
    jabatan character varying(20) NOT NULL,
    dokter_id smallint,
    skema_gaji character varying(20),
    gaji_pokok bigint DEFAULT 0 NOT NULL,
    persen_komisi numeric(5,2),
    aktif boolean DEFAULT true NOT NULL,
    dibuat_pada timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT karyawan_gaji_pokok_check CHECK ((gaji_pokok >= 0)),
    CONSTRAINT karyawan_jabatan_check CHECK (((jabatan)::text = ANY ((ARRAY['dokter'::character varying, 'paramedis'::character varying, 'groomer'::character varying, 'frontliner'::character varying, 'lainnya'::character varying])::text[]))),
    CONSTRAINT karyawan_persen_komisi_check CHECK (((persen_komisi >= (0)::numeric) AND (persen_komisi <= (100)::numeric))),
    CONSTRAINT karyawan_skema_gaji_check CHECK (((skema_gaji)::text = ANY ((ARRAY['tetap'::character varying, 'komisi'::character varying, 'campuran'::character varying])::text[])))
);


--
-- Name: karyawan_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.karyawan ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.karyawan_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: layanan; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.layanan (
    id smallint NOT NULL,
    kode character varying(30) NOT NULL,
    nama character varying(50) NOT NULL,
    jalur character varying(10),
    aktif boolean DEFAULT true NOT NULL,
    harga bigint,
    CONSTRAINT layanan_harga_check CHECK ((harga >= 0)),
    CONSTRAINT layanan_jalur_check CHECK (((jalur)::text = ANY ((ARRAY['medis'::character varying, 'grooming'::character varying])::text[])))
);


--
-- Name: layanan_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.layanan ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.layanan_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: pemilik; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pemilik (
    id bigint NOT NULL,
    nama_owner character varying(100) NOT NULL,
    no_hp character varying(15) NOT NULL,
    alamat text,
    dibuat_pada timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT pemilik_no_hp_check CHECK (((no_hp)::text ~ '^08[0-9]{9,11}$'::text))
);


--
-- Name: pemilik_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.pemilik ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.pemilik_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: pengguna; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pengguna (
    id bigint NOT NULL,
    nama_pengguna character varying(50) NOT NULL,
    kata_sandi_hash text NOT NULL,
    peran character varying(12) NOT NULL,
    aktif boolean DEFAULT true NOT NULL,
    dibuat_pada timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT pengguna_peran_check CHECK (((peran)::text = ANY ((ARRAY['admin'::character varying, 'superadmin'::character varying])::text[])))
);


--
-- Name: pengguna_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.pengguna ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.pengguna_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: urutan_tagihan; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.urutan_tagihan
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: tagihan; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tagihan (
    no_tagihan character varying(20) DEFAULT ('TGH-'::text || lpad((nextval('public.urutan_tagihan'::regclass))::text, 4, '0'::text)) NOT NULL,
    booking_id character varying(20),
    pemilik_id bigint NOT NULL,
    hewan_id bigint NOT NULL,
    dokter_id smallint,
    total bigint DEFAULT 0 NOT NULL,
    status_tagihan character varying(20) DEFAULT 'menunggu_pembayaran'::character varying NOT NULL,
    tanggal_tagihan date DEFAULT CURRENT_DATE NOT NULL,
    dibayar_pada timestamp with time zone,
    dibuat_oleh bigint,
    dibuat_pada timestamp with time zone DEFAULT now() NOT NULL,
    diperbarui_pada timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT tagihan_status_tagihan_check CHECK (((status_tagihan)::text = ANY ((ARRAY['menunggu_pembayaran'::character varying, 'sudah_dibayar'::character varying])::text[]))),
    CONSTRAINT tagihan_total_check CHECK ((total >= 0))
);


--
-- Name: tagihan_item; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tagihan_item (
    id bigint NOT NULL,
    no_tagihan character varying(20) NOT NULL,
    tipe character varying(10) NOT NULL,
    layanan_id smallint,
    barang_id integer,
    karyawan_id smallint,
    nama_item character varying(100) NOT NULL,
    jumlah integer DEFAULT 1 NOT NULL,
    harga_satuan bigint NOT NULL,
    subtotal bigint GENERATED ALWAYS AS ((jumlah * harga_satuan)) STORED,
    CONSTRAINT tagihan_item_check CHECK (((((tipe)::text = 'layanan'::text) AND (layanan_id IS NOT NULL) AND (barang_id IS NULL)) OR (((tipe)::text = ANY ((ARRAY['obat'::character varying, 'alat'::character varying])::text[])) AND (barang_id IS NOT NULL) AND (layanan_id IS NULL)))),
    CONSTRAINT tagihan_item_harga_satuan_check CHECK ((harga_satuan >= 0)),
    CONSTRAINT tagihan_item_jumlah_check CHECK ((jumlah > 0)),
    CONSTRAINT tagihan_item_tipe_check CHECK (((tipe)::text = ANY ((ARRAY['layanan'::character varying, 'obat'::character varying, 'alat'::character varying])::text[])))
);


--
-- Name: tagihan_item_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.tagihan_item ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.tagihan_item_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: barang barang_nama_jenis_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.barang
    ADD CONSTRAINT barang_nama_jenis_key UNIQUE (nama, jenis);


--
-- Name: barang barang_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.barang
    ADD CONSTRAINT barang_pkey PRIMARY KEY (id);


--
-- Name: booking booking_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.booking
    ADD CONSTRAINT booking_idempotency_key_key UNIQUE (idempotency_key);


--
-- Name: booking booking_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.booking
    ADD CONSTRAINT booking_pkey PRIMARY KEY (booking_id);


--
-- Name: dokter dokter_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dokter
    ADD CONSTRAINT dokter_pkey PRIMARY KEY (id);


--
-- Name: hewan hewan_pemilik_id_nama_hewan_jenis_hewan_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hewan
    ADD CONSTRAINT hewan_pemilik_id_nama_hewan_jenis_hewan_key UNIQUE (pemilik_id, nama_hewan, jenis_hewan);


--
-- Name: hewan hewan_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hewan
    ADD CONSTRAINT hewan_pkey PRIMARY KEY (id);


--
-- Name: karyawan karyawan_dokter_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.karyawan
    ADD CONSTRAINT karyawan_dokter_id_key UNIQUE (dokter_id);


--
-- Name: karyawan karyawan_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.karyawan
    ADD CONSTRAINT karyawan_pkey PRIMARY KEY (id);


--
-- Name: layanan layanan_kode_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.layanan
    ADD CONSTRAINT layanan_kode_key UNIQUE (kode);


--
-- Name: layanan layanan_nama_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.layanan
    ADD CONSTRAINT layanan_nama_key UNIQUE (nama);


--
-- Name: layanan layanan_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.layanan
    ADD CONSTRAINT layanan_pkey PRIMARY KEY (id);


--
-- Name: pemilik pemilik_no_hp_nama_owner_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pemilik
    ADD CONSTRAINT pemilik_no_hp_nama_owner_key UNIQUE (no_hp, nama_owner);


--
-- Name: pemilik pemilik_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pemilik
    ADD CONSTRAINT pemilik_pkey PRIMARY KEY (id);


--
-- Name: pengguna pengguna_nama_pengguna_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pengguna
    ADD CONSTRAINT pengguna_nama_pengguna_key UNIQUE (nama_pengguna);


--
-- Name: pengguna pengguna_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pengguna
    ADD CONSTRAINT pengguna_pkey PRIMARY KEY (id);


--
-- Name: tagihan_item tagihan_item_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tagihan_item
    ADD CONSTRAINT tagihan_item_pkey PRIMARY KEY (id);


--
-- Name: tagihan tagihan_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tagihan
    ADD CONSTRAINT tagihan_pkey PRIMARY KEY (no_tagihan);


--
-- Name: idx_booking_pemilik; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_booking_pemilik ON public.booking USING btree (pemilik_id);


--
-- Name: idx_booking_waktu; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_booking_waktu ON public.booking USING btree (tanggal_kedatangan, jam_kedatangan);


--
-- Name: idx_tagihan_booking; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tagihan_booking ON public.tagihan USING btree (booking_id);


--
-- Name: idx_tagihan_dokter; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tagihan_dokter ON public.tagihan USING btree (dokter_id);


--
-- Name: idx_tagihan_item_karyawan; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tagihan_item_karyawan ON public.tagihan_item USING btree (karyawan_id);


--
-- Name: idx_tagihan_item_tagihan; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tagihan_item_tagihan ON public.tagihan_item USING btree (no_tagihan);


--
-- Name: idx_tagihan_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tagihan_status ON public.tagihan USING btree (status_tagihan);


--
-- Name: idx_tagihan_tanggal; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tagihan_tanggal ON public.tagihan USING btree (tanggal_tagihan);


--
-- Name: uq_booking_hewan_waktu; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_booking_hewan_waktu ON public.booking USING btree (hewan_id, tanggal_kedatangan, jam_kedatangan) WHERE ((status_booking)::text <> 'dibatalkan'::text);


--
-- Name: booking booking_dibuat_oleh_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.booking
    ADD CONSTRAINT booking_dibuat_oleh_fkey FOREIGN KEY (dibuat_oleh) REFERENCES public.pengguna(id);


--
-- Name: booking booking_dokter_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.booking
    ADD CONSTRAINT booking_dokter_id_fkey FOREIGN KEY (dokter_id) REFERENCES public.dokter(id);


--
-- Name: booking booking_hewan_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.booking
    ADD CONSTRAINT booking_hewan_id_fkey FOREIGN KEY (hewan_id) REFERENCES public.hewan(id);


--
-- Name: booking booking_layanan_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.booking
    ADD CONSTRAINT booking_layanan_id_fkey FOREIGN KEY (layanan_id) REFERENCES public.layanan(id);


--
-- Name: booking booking_pemilik_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.booking
    ADD CONSTRAINT booking_pemilik_id_fkey FOREIGN KEY (pemilik_id) REFERENCES public.pemilik(id);


--
-- Name: hewan hewan_pemilik_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hewan
    ADD CONSTRAINT hewan_pemilik_id_fkey FOREIGN KEY (pemilik_id) REFERENCES public.pemilik(id);


--
-- Name: karyawan karyawan_dokter_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.karyawan
    ADD CONSTRAINT karyawan_dokter_id_fkey FOREIGN KEY (dokter_id) REFERENCES public.dokter(id);


--
-- Name: tagihan tagihan_booking_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tagihan
    ADD CONSTRAINT tagihan_booking_id_fkey FOREIGN KEY (booking_id) REFERENCES public.booking(booking_id);


--
-- Name: tagihan tagihan_dibuat_oleh_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tagihan
    ADD CONSTRAINT tagihan_dibuat_oleh_fkey FOREIGN KEY (dibuat_oleh) REFERENCES public.pengguna(id);


--
-- Name: tagihan tagihan_dokter_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tagihan
    ADD CONSTRAINT tagihan_dokter_id_fkey FOREIGN KEY (dokter_id) REFERENCES public.dokter(id);


--
-- Name: tagihan tagihan_hewan_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tagihan
    ADD CONSTRAINT tagihan_hewan_id_fkey FOREIGN KEY (hewan_id) REFERENCES public.hewan(id);


--
-- Name: tagihan_item tagihan_item_barang_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tagihan_item
    ADD CONSTRAINT tagihan_item_barang_id_fkey FOREIGN KEY (barang_id) REFERENCES public.barang(id);


--
-- Name: tagihan_item tagihan_item_karyawan_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tagihan_item
    ADD CONSTRAINT tagihan_item_karyawan_id_fkey FOREIGN KEY (karyawan_id) REFERENCES public.karyawan(id);


--
-- Name: tagihan_item tagihan_item_layanan_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tagihan_item
    ADD CONSTRAINT tagihan_item_layanan_id_fkey FOREIGN KEY (layanan_id) REFERENCES public.layanan(id);


--
-- Name: tagihan_item tagihan_item_no_tagihan_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tagihan_item
    ADD CONSTRAINT tagihan_item_no_tagihan_fkey FOREIGN KEY (no_tagihan) REFERENCES public.tagihan(no_tagihan) ON DELETE CASCADE;


--
-- Name: tagihan tagihan_pemilik_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tagihan
    ADD CONSTRAINT tagihan_pemilik_id_fkey FOREIGN KEY (pemilik_id) REFERENCES public.pemilik(id);


--
-- PostgreSQL database dump complete
--

\unrestrict bkvW95KidkychvzZhmXz9JxfLc2iS17NTUWVcdSQyDaTVnXFsWW0ntjJFhEMqD6

