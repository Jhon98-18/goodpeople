# 周罗盘 (Weekly Compass) - 角色小动物图标系统与组件管理规范

## 一、系统架构与设计说明
本系统为「周罗盘」核心的角色管理、今日时间轴、周要务以及空态页面提供统一的小动物视觉资产与前端组件映射支持。

### 1. 视觉语言标准
- **风格定位**：日系治愈系手账风、MUJI 无印良品式自然低饱和色调、温暖温润的手绘质感。
- **画布与规格**：统一采用 `256 × 256 px` 纯矢量 SVG 格式，主体物占比严格控制在 `75% ~ 85%`。
- **笔触与色彩**：
  - 线稿统一为 `2.2px` 墨绿手工笔触 (`#637D53` / `#8A9A7B`)；
  - 角色底色采用自然温和米白 (`#FFF8F0`) 与奶灰暖杏 (`#F4ECE1`)；
  - 装饰点缀采用陶土红 (`#D89A84`)、鼠尾草绿 (`#A8C18F`) 与暖赭金 (`#D9B36F`)；
  - 纯净透明底，无复杂商业 IP 元素，无水印与外边框。

---

## 二、角色与动物语义映射表

| 角色类型 (Role) | 推荐动物 (Animal) | 动作与意象 | 寓意与手账场景 | Asset Placeholder |
|---|---|---|---|---|
| **自我照顾 (Self Care)** | `cat` (小猫) | 闭眼微笑抱着陶土红大爱心 | 独处充电、情绪舒缓、自我接纳 | `{{DATA:IMAGE:IMAGE_34}}` |
| **认真工作 (Work)** | `beaver` (小海狸) | 戴复古细框眼镜、抱着手账本与小铅笔 | 专注深潜、要务推进、踏实笃行 | `{{DATA:IMAGE:IMAGE_35}}` |
| **家人陪伴 (Family)** | `elephant` (小象) | 大象象鼻温柔依偎着小象、上方爱心 | 亲情滋养、温暖港湾、耐心守护 | `{{DATA:IMAGE:IMAGE_36}}` |
| **健康生活 (Health)** | `rabbit` (小兔子) | 长耳微动、伸展怀抱着有机大胡萝卜 | 规律作息、活力运动、轻食补水 | `{{DATA:IMAGE:IMAGE_37}}` |
| **慢慢成长 (Growth)** | `squirrel` (小松鼠) | 蓬松大尾巴、小心呵护捧着萌芽与橡果 | 持续精进、慢慢扎根、孕育希望 | `{{DATA:IMAGE:IMAGE_38}}` |
| **自定义角色 (Custom)** | 用户自选或 `default` | 默认回退为嫩芽花盆或所选动物 | 自由定制、无限可能 | `{{DATA:IMAGE:IMAGE_12}}` |

---

## 三、前端目录结构与映射代码实现

### 1. 资源目录规划
```bash
src/
└── assets/
    └── illustrations/
        └── animals/
            ├── cat.svg        # 自我照顾
            ├── beaver.svg     # 认真工作
            ├── elephant.svg   # 家人陪伴
            ├── rabbit.svg     # 健康生活
            └── squirrel.svg   # 慢慢成长
```

### 2. 映射管理文件 (`src/constants/animalIcons.ts`)
```typescript
export type AnimalType = 'cat' | 'beaver' | 'elephant' | 'rabbit' | 'squirrel';

export interface AnimalMeta {
  id: AnimalType;
  name: string;
  defaultRole: string;
  defaultRoleKey: string;
  accentColor: string;
  bgLightColor: string;
  svgPlaceholder: string;
  description: string;
}

export const ANIMAL_REGISTRY: Record<AnimalType, AnimalMeta> = {
  cat: {
    id: 'cat',
    name: '治愈小猫',
    defaultRole: '自我照顾',
    defaultRoleKey: 'self_care',
    accentColor: '#D89A84',
    bgLightColor: '#FFF1ED',
    svgPlaceholder: '{{DATA:IMAGE:IMAGE_34}}',
    description: '闭眼抱着爱心，享受独处的平和与自洽'
  },
  beaver: {
    id: 'beaver',
    name: '专注海狸',
    defaultRole: '认真工作',
    defaultRoleKey: 'work',
    accentColor: '#8A9A7B',
    bgLightColor: '#F2F6EF',
    svgPlaceholder: '{{DATA:IMAGE:IMAGE_35}}',
    description: '戴眼镜伏案，双手握铅笔与手账本'
  },
  elephant: {
    id: 'elephant',
    name: '温情小象',
    defaultRole: '家人陪伴',
    defaultRoleKey: 'family',
    accentColor: '#A8C18F',
    bgLightColor: '#F4F8F1',
    svgPlaceholder: '{{DATA:IMAGE:IMAGE_36}}',
    description: '大象依偎抚慰小象，亲昵守护'
  },
  rabbit: {
    id: 'rabbit',
    name: '活力小兔',
    defaultRole: '健康生活',
    defaultRoleKey: 'health',
    accentColor: '#E8A593',
    bgLightColor: '#FDF3F0',
    svgPlaceholder: '{{DATA:IMAGE:IMAGE_37}}',
    description: '伸展身体抱着胡萝卜，元气满满'
  },
  squirrel: {
    id: 'squirrel',
    name: '笃定松鼠',
    defaultRole: '慢慢成长',
    defaultRoleKey: 'growth',
    accentColor: '#D9B36F',
    bgLightColor: '#FBF6EC',
    svgPlaceholder: '{{DATA:IMAGE:IMAGE_38}}',
    description: '蓬松大尾巴环抱，悉心呵护生机萌芽'
  }
};

// 角色语义默认动物推荐映射 (非永久绑定，支持用户自定义更换)
export const DEFAULT_ROLE_ANIMAL_MAP: Record<string, AnimalType> = {
  self_care: 'cat',
  work: 'beaver',
  family: 'elephant',
  health: 'rabbit',
  growth: 'squirrel'
};
```

### 3. 通用前端组件 (`src/components/RoleAnimalIcon.tsx`)
```tsx
import React from 'react';
import { AnimalType, ANIMAL_REGISTRY } from '../constants/animalIcons';

export type IconSize = 'sm' | 'md' | 'lg' | 'xl' | number;
export type IconVariant = 'default' | 'badge' | 'stamp' | 'pure';

interface RoleAnimalIconProps {
  animal?: AnimalType | string;
  size?: IconSize;
  backgroundColor?: string;
  variant?: IconVariant;
  className?: string;
  onClick?: () => void;
}

export const RoleAnimalIcon: React.FC<RoleAnimalIconProps> = ({
  animal = 'cat',
  size = 'md',
  backgroundColor,
  variant = 'stamp',
  className = '',
  onClick
}) => {
  const meta = ANIMAL_REGISTRY[animal as AnimalType] || ANIMAL_REGISTRY['cat'];

  // 尺寸映射
  const sizeMap: Record<string, number> = {
    sm: 36,
    md: 48,
    lg: 64,
    xl: 88
  };
  const pixelSize = typeof size === 'number' ? size : sizeMap[size] || 48;

  // 样式容器类型
  const containerClasses = {
    stamp: 'rounded-2xl border border-dashed border-[#8A9A7B]/40 shadow-sm flex items-center justify-center p-1',
    badge: 'rounded-full border-2 border-[#8A9A7B]/30 shadow-xs flex items-center justify-center p-1',
    default: 'rounded-xl flex items-center justify-center',
    pure: 'flex items-center justify-center'
  };

  const bg = backgroundColor || meta.bgLightColor;

  return (
    <div
      className={`relative inline-flex select-none transition-transform active:scale-95 ${containerClasses[variant]} ${className}`}
      style={{
        width: pixelSize,
        height: pixelSize,
        backgroundColor: variant === 'pure' ? 'transparent' : bg
      }}
      onClick={onClick}
      title={`${meta.defaultRole} · ${meta.name}`}
    >
      <img
        src={meta.svgPlaceholder}
        alt={meta.name}
        className="w-full h-full object-contain pointer-events-none"
        loading="lazy"
      />
    </div>
  );
};
```

---

## 四、最终验收要点验证
1. **画风统一性**：5 种动物均统一为 256x256、墨绿 2.2px 手绘轮廓、无印良品莫兰迪低饱和配色，无任何 Emoji 或杂乱阴影。
2. **特征高辨识度**：猫咪爱心、海狸大板牙与眼镜手账、大象小象依偎长鼻、兔子长耳与胡萝卜、松鼠大尾巴与萌芽，形态特征鲜明。
3. **解耦与灵活性**：角色与动物通过映射配置解耦，预留自定义角色与任意动物自选支持。
4. **零破坏性**：业务逻辑与卡片布局不受影响，随时可作为组件直接替换现有角色列表与周罗盘卡片！
