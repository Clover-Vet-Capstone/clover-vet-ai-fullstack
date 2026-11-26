import { useRef, useEffect } from 'react'
import { reviewFoto, ulasan } from '../../constants/beranda.js'
import useSlider from '../../hooks/useSlider.js'
import SliderDots from '../SliderDots.jsx'
import { getSlot } from '../../utils/slider.js'
import Bintang from '../Bintang.jsx'

function UlasanSection() {
    const { index, goTo, pause, resume, dragging, dragOffset, dragHandlers } =
        useSlider(ulasan.length, 6000)

    const prevIndex = useRef(index)
    useEffect(() => {
        prevIndex.current = index
    }, [index])

    return (
        <section className="section">
            <div className="container">
                <h2 className="section-title">Review Pelanggan</h2>
                <p className="section-subtitle">
                    Kebahagiaan anabul adalah prioritas kami. Simak cerita hangat mereka yang telah mempercayakan kesehatan sahabat berbulunya di sini.
                </p>

                <div
                    className={`ulasan-slider ${dragging ? 'dragging' : ''}`}
                    onMouseEnter={pause}
                    onMouseLeave={resume}
                    {...dragHandlers}
                >
                    <div className="ulasan-track">
                        {ulasan.map((item, i) => {
                            const slot = getSlot(i, index, ulasan.length)
                            const prevSlot = getSlot(i, prevIndex.current, ulasan.length)
                            const jump = Math.abs(slot - prevSlot) > 1

                            return (
                                <div
                                    key={item.nama}
                                    className={`ulasan-slide ${jump ? 'no-anim' : ''}`}
                                    style={{
                                        transform: `translateX(calc(${slot} * (100% + 24px) + ${dragOffset}px))`,
                                    }}
                                    aria-hidden={slot !== 0}
                                >
                                    <img src={reviewFoto} alt="Pelanggan Clover Vet bersama anabulnya" className="ulasan-foto" />

                                    <article className="ulasan-card">
                                        <p className="ulasan-komentar">"{item.komentar}"</p>
                                        <p className="ulasan-nama">- {item.nama}{item.hewan && ` (${item.hewan})`}</p>
                                        <Bintang nilai={item.rating} />
                                    </article>
                                </div>
                            )
                        })}
                    </div>
                </div>

                <SliderDots total={ulasan.length} active={index} onChange={goTo} />
            </div>
        </section>
    )
}

export default UlasanSection