"use client"

import { useRef, useState, type ComponentProps, type MouseEvent } from "react"
import { usePathname } from "next/navigation"
import { flushSync } from "react-dom"
import { XIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { isEnglishPath, UI } from "@/lib/i18n"
import { cn } from "@/lib/utils"

// 원본이 화면에 보이는 크기의 이 배수보다 크면, 팝업에서 이미지를 눌렀을 때 닫지 않고 원본 크기로 바꿉니다 (주로 모바일)
const ACTUAL_SIZE_RATIO = 1.5

// 글 본문 이미지. 누르면 화면 전체 팝업에서 크게 보여 줍니다 (원본보다 크게 늘리지는 않음).
// - 닫기: 이미지·바깥 클릭, Esc, 닫기 버튼
// - 좁은 화면: 이미지를 누르면 원본 크기 ↔ 화면 맞춤을 오가고, 원본 크기에서는 밀어서 봅니다
// src는 basePath를 붙인 값을 받습니다 (basePath는 서버에서만 읽히므로 mdx-components.tsx에서 계산).
export function ZoomableImage({ alt = "", className, src, ...props }: ComponentProps<"img">) {
  const [open, setOpen] = useState(false)
  const [actualSize, setActualSize] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const t = UI[isEnglishPath(usePathname()) ? "en" : "ko"].imageZoom

  function handleOpenChange(next: boolean) {
    if (next) setActualSize(false)
    setOpen(next)
  }

  function handleImageClick(event: MouseEvent<HTMLImageElement>) {
    if (actualSize) {
      setActualSize(false)
      return
    }
    const image = event.currentTarget
    const rect = image.getBoundingClientRect()
    if (image.naturalWidth <= rect.width * ACTUAL_SIZE_RATIO) {
      setOpen(false)
      return
    }
    // 누른 지점이 화면 가운데에 오도록, 크기를 먼저 바꾼 뒤 스크롤합니다
    const ratioX = (event.clientX - rect.left) / rect.width
    const ratioY = (event.clientY - rect.top) / rect.height
    flushSync(() => setActualSize(true))
    const scroller = scrollRef.current
    scroller?.scrollTo(
      image.offsetLeft + image.offsetWidth * ratioX - scroller.clientWidth / 2,
      image.offsetTop + image.offsetHeight * ratioY - scroller.clientHeight / 2,
    )
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {/* not-prose: 본문 서식의 이미지 여백 대신 버튼에 같은 여백을 주어, 포커스 테두리가 이미지에 맞게 보이게 함 */}
      <DialogTrigger
        aria-label={t.open(alt)}
        className="not-prose mx-auto my-8 block w-fit max-w-full cursor-zoom-in outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-primary"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt={alt} loading="lazy" src={src} {...props} className={cn("h-auto max-w-full", className)} />
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        className="inset-0 block h-dvh w-full max-w-none translate-x-0 translate-y-0 bg-black/85 p-0 ring-0 sm:max-w-none"
      >
        <DialogTitle className="sr-only">{alt || t.title}</DialogTitle>
        <div
          ref={scrollRef}
          className="absolute inset-0 flex overflow-auto overscroll-contain p-4 sm:p-8"
          onClick={(event) => {
            if (event.target === event.currentTarget) setOpen(false)
          }}
        >
          {/* 설명은 위 제목이 읽어 주므로 alt는 비움 */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            alt=""
            src={src}
            onClick={handleImageClick}
            className={cn(
              "m-auto h-auto shrink-0 bg-background",
              actualSize ? "max-w-none cursor-zoom-out" : "max-h-full max-w-full cursor-pointer object-contain",
            )}
          />
        </div>
        <DialogClose render={<Button variant="secondary" size="icon" className="absolute top-3 right-3" />}>
          <XIcon />
          <span className="sr-only">{t.close}</span>
        </DialogClose>
      </DialogContent>
    </Dialog>
  )
}
