import {
  LuBackpack, LuBookOpen, LuBot, LuBox, LuCircuitBoard, LuCpu, LuGem, LuGlasses, LuLaptop, LuMouse,
  LuCable, LuMonitor, LuPen, LuRadar, LuSmartphone, LuSparkles, LuSprayCan, LuWatch, LuWrench, LuZap,
} from "react-icons/lu";
import type { IconType } from "react-icons";

const MAP: Record<string, IconType> = {
  cpu: LuCpu, radar: LuRadar, circuit: LuCircuitBoard, zap: LuZap, bot: LuBot, wrench: LuWrench, box: LuBox,
  laptop: LuLaptop, mouse: LuMouse, phone: LuSmartphone, book: LuBookOpen, backpack: LuBackpack, watch: LuWatch,
  glasses: LuGlasses, spray: LuSprayCan, gem: LuGem, monitor: LuMonitor, cable: LuCable, smartphone: LuSmartphone,
  pen: LuPen, sparkles: LuSparkles,
};

export default function CategoryIcon({ name, className }: { name?: string | null; className?: string }) {
  const Icon = (name && MAP[name]) || LuBox;
  return <Icon className={className} aria-hidden />;
}
