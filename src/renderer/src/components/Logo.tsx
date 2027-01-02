import { useI18n } from '../hooks/useI18n'

interface LogoProps {
  size?: number
  className?: string
  /** 旁边已有可见「拾帧」文字时传 true：SVG 不输出 role 与 aria-label，读屏只播报一次 */
  decorative?: boolean
}

/**
 * 拾帧的品牌标：俯视的匣里插着照片（三原色拍立得造型）。
 * 几何与色值和 build/icon.svg（512）同源；小尺寸下省略细节（翼卡、山形、内高光），
 * 避免 28px 时糊成一片。
 */
export default function Logo({ size = 28, className = '', decorative = false }: LogoProps) {
  const { t } = useI18n()
  const detailed = size >= 44
  const a11y = decorative ? {} : { role: 'img' as const, 'aria-label': t('app.name') }
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" className={className} {...a11y}>
      <defs>
        <linearGradient id="px-logo-case" x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#F7FAFC" />
          <stop offset="0.55" stopColor="#E8EEF4" />
          <stop offset="1" stopColor="#D3DCE6" />
        </linearGradient>
      </defs>

      {/* 方形圆角底 */}
      <rect width="512" height="512" rx="87.04" fill="#14161B" />

      {/* 外框 */}
      <rect x="51.2" y="51.2" width="409.6" height="409.6" rx="38.4" fill="url(#px-logo-case)" />
      {detailed && (
        <rect
          x="59.392"
          y="59.392"
          width="393.216"
          height="393.216"
          rx="34.304"
          fill="none"
          stroke="#FFFDF7"
          strokeOpacity="0.45"
          strokeWidth="2.56"
        />
      )}

      {/* 内凹 */}
      <rect x="79.36" y="79.36" width="353.28" height="353.28" rx="16.384" fill="#2A2E36" />

      {/* 三张照片：小尺寸只保留主体那张 */}
      {detailed && (
        <>
          <g transform="rotate(-17 199.68 220.16)">
            <rect x="97.28" y="97.28" width="204.8" height="245.76" rx="6.144" fill="#F7FAFC" />
            <rect
              x="110.592"
              y="110.592"
              width="178.176"
              height="171.52"
              rx="3.072"
              fill="#5B9FE8"
            />
            <path
              d="M 110.592 282.112 L 181.8624 182.6304 L 221.06112 230.656 L 253.1328 192.9216 L 288.768 282.112 Z"
              fill="#14161B"
              opacity="0.24"
            />
          </g>
          <g transform="rotate(14 261.12 209.92)">
            <rect x="158.72" y="87.04" width="204.8" height="245.76" rx="6.144" fill="#F7FAFC" />
            <rect
              x="172.032"
              y="100.352"
              width="178.176"
              height="171.52"
              rx="3.072"
              fill="#F5C344"
            />
            <path
              d="M 172.032 271.872 L 243.3024 172.3904 L 282.50112 220.416 L 314.5728 182.6816 L 350.208 271.872 Z"
              fill="#14161B"
              opacity="0.24"
            />
          </g>
        </>
      )}

      {/* 主体照片：珊瑚红 */}
      <g transform="rotate(-1 235.52 250.88)">
        <rect x="133.12" y="128" width="204.8" height="245.76" rx="6.144" fill="#F7FAFC" />
        <rect x="146.432" y="141.312" width="178.176" height="171.52" rx="3.072" fill="#F2604A" />
        {detailed && (
          <path
            d="M 146.432 312.832 L 217.7024 213.3504 L 256.90112 261.376 L 288.9728 223.6416 L 324.608 312.832 Z"
            fill="#14161B"
            opacity="0.24"
          />
        )}
      </g>

      {/* 井口压暗，与 build/icon.svg 的叠放顺序一致（盖在照片之上） */}
      <rect x="79.36" y="79.36" width="353.28" height="23.04" rx="9.216" fill="#000" opacity="0.2" />
    </svg>
  )
}
