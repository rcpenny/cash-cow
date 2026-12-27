import React from 'react';
import { View, Text, Image } from '@tarojs/components';
import oaktreeEmblem from '@/assets/oaktree-club-emblem.jpg';

export type MacButtonVariant = 'default' | 'secondary' | 'cobalt' | 'danger';

interface MacButtonProps {
  variant?: MacButtonVariant;
  block?: boolean;
  disabled?: boolean;
  className?: string;
  onClick?: () => void;
  children: React.ReactNode;
}

/**
 * 1984 Macintosh HIG 按钮原语：
 * - default：标志性双框默认键（外环凹槽 + 暖白微凸键帽，按下反白）
 * - secondary：标准 Snow White 哑光立体键
 * - cobalt / danger：克制淡钴蓝（新增/买回）与淡朱红（清仓）
 */
export const MacButton: React.FC<MacButtonProps> = ({
  variant = 'secondary',
  block = false,
  disabled = false,
  className = '',
  onClick,
  children,
}) => {
  const variantCls =
    variant === 'cobalt'
      ? 'mac-btn-cobalt'
      : variant === 'danger'
        ? 'mac-btn-danger'
        : '';

  const btn = (
    <View
      className={`mac-btn ${variantCls} ${block ? 'is-block' : ''} ${
        disabled ? 'is-disabled' : ''
      } ${className}`.trim()}
      onClick={() => {
        if (!disabled && onClick) onClick();
      }}
    >
      {children}
    </View>
  );

  if (variant === 'default') {
    return (
      <View className={`mac-btn-default-ring ${block ? 'is-block' : ''}`}>
        {btn}
      </View>
    );
  }

  return btn;
};

/** 1984 Apple 说明书 / Classic Mac 标志性双细横线 */
export const MacDoubleRule: React.FC<{ className?: string }> = ({ className = '' }) => (
  <View className={`mac-double-rule-thin ${className}`.trim()} />
);

/** 经典 Macintosh 凹槽斜纹进度条（替代圆角胶囊条） */
export const MacProgressBar: React.FC<{ percent: number; className?: string }> = ({
  percent,
  className = '',
}) => {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <View className={`mac-progress-trough ${className}`.trim()}>
      <View className='mac-progress-fill' style={{ width: `${clamped}%` }} />
    </View>
  );
};

interface MacSegmentedOption<T extends string> {
  value: T;
  label: string;
}

interface MacSegmentedProps<T extends string> {
  value: T;
  options: ReadonlyArray<MacSegmentedOption<T>>;
  onChange: (value: T) => void;
  block?: boolean;
  className?: string;
}

/** Snow White 塑料凹槽分段开关（展柜/列表、反馈分类） */
export function MacSegmented<T extends string>({
  value,
  options,
  onChange,
  block = false,
  className = '',
}: MacSegmentedProps<T>) {
  return (
    <View className={`mac-seg-groove ${block ? 'is-block' : ''} ${className}`.trim()}>
      {options.map((opt) => (
        <View
          key={opt.value}
          className={`mac-seg-btn ${value === opt.value ? 'active' : ''}`}
          onClick={() => onChange(opt.value)}
        >
          <Text>{opt.label}</Text>
        </View>
      ))}
    </View>
  );
}

interface MacStepperProps {
  value: string | number;
  onMinus: () => void;
  onPlus: () => void;
}

/** 经典 Macintosh 方形键帽 + 内凹白底数值槽步进器 */
export const MacStepper: React.FC<MacStepperProps> = ({ value, onMinus, onPlus }) => (
  <View className='mac-stepper'>
    <View className='mac-step-key' onClick={onMinus}>
      <Text>−</Text>
    </View>
    <View className='mac-inset-val'>
      <Text>{value}</Text>
    </View>
    <View className='mac-step-key' onClick={onPlus}>
      <Text>+</Text>
    </View>
  </View>
);

interface MacTerminalProps {
  title: string;
  badge: string;
  isLedger?: boolean;
  ventsCount?: number;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

/**
 * 1984 Snow White Macintosh CRT 终端组件（全站所有汇总 / 经营账本 / 播报的统一容器）
 * 外壳零黑边，内凹冷灰绿扫描线玻璃 + 双横线头标 + 5 彩微标 + 软驱槽 + 散热格栅
 */
export const MacTerminal: React.FC<MacTerminalProps> = ({
  title,
  badge,
  isLedger = false,
  ventsCount = 22,
  className = '',
  style,
  children,
}) => (
  <View className={`mac-crt-shell ${className}`.trim()} style={style}>
    <View className='mac-crt-recess'>
      <View className={`mac-crt-glass ${isLedger ? 'is-ledger' : ''}`}>
        <View className='mac-crt-scanlines' />
        <View className='mac-crt-head'>
          <Text className='mac-crt-kicker'>{title}</Text>
          <Text className='mac-crt-pill'>{badge}</Text>
        </View>
        <View className='mac-double-rule' />
        {children}
      </View>
    </View>
    <View className='mac-crt-chin'>
      <View className='mac-badge-frame'>
        <View className='mac-badge-well'>
          <Image className='mac-oaktree-emblem' src={oaktreeEmblem} mode='scaleToFill' />
        </View>
        <View className='mac-led-dot' />
      </View>
      <View className='mac-drives'>
        <View className='mac-floppy-slot'>
          <View className='mac-floppy-slit'>
            <View className='mac-floppy-notch' />
          </View>
        </View>
        <View className='mac-eject-key' />
      </View>
    </View>
    <View className='mac-vents'>
      {Array.from({ length: ventsCount }).map((_, i) => (
        <View className='mac-vent' key={i} />
      ))}
    </View>
  </View>
);
