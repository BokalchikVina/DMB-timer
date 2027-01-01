/** Живой фон приложения. Статичный меш-градиент + один медленный блик: ничего
 *  не размывается в движении, поэтому на телефоне не лагает. Если пользователь
 *  поставил свою фотографию — она ложится под лёгкое затемнение. */
export function Aurora({ photo }: { photo?: string | null }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden [contain:strict]">
      {photo ? (
        <>
          <img
            src={photo}
            alt=""
            className="absolute inset-0 size-full object-cover"
            style={{ opacity: 0.55 }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(5,6,10,0.55), rgba(5,6,10,0.35) 40%, rgba(5,6,10,0.8))',
            }}
          />
        </>
      ) : (
        <>
          <div className="mesh-bg" />
          <div className="sheen" />
        </>
      )}

      {/* мягкий верхний свет */}
      <div
        className="absolute inset-0"
        style={{ background: 'radial-gradient(120% 80% at 50% -10%, rgba(255,255,255,0.05), transparent 58%)' }}
      />

      <div className="grain" />

      {/* виньетка — спокойная, без «свечения» */}
      <div
        className="absolute inset-0"
        style={{ background: 'radial-gradient(140% 100% at 50% 45%, transparent 46%, rgba(0,0,0,0.62) 100%)' }}
      />
    </div>
  )
}
