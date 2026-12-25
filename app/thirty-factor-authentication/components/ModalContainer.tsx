import Image from 'next/image'
import { PropsWithChildren } from 'react'

export const ModalContainer = ({
  children,
  onClose,
}: PropsWithChildren & { onClose: () => void }) => {
  return (
    <>
      <div className="fixed bg-white max-w-[500px] min-w-[400px] border shadow-lg left-[50%] -translate-x-[50%] top-[35%] -translate-y-[50%] py-4 px-6 rounded-lg z-100">
        <Image
          className="absolute top-6 right-6 cursor-pointer"
          src="/idle_game/icons/close.svg"
          alt="close"
          height={20}
          width={20}
          onClick={onClose}
        />
        {children}
      </div>
      <div
        className="fixed top-0 left-0 w-screen h-screen bg-black/60 cursor-pointer z-50"
        onClick={onClose}
      />
    </>
  )
}
