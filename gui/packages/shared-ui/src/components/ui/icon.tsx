import {
  Component,
  createContext,
  useContext,
  type CSSProperties,
  type ReactNode,
} from "react";
import { HugeiconsIcon, type IconSvgElement } from "./hugeicons-icon";
import { Bug01Icon, SidebarLeftIcon } from "@hugeicons/core-free-icons";
import { useSyncExternalStore } from "react";
import { cn } from "../../lib/utils";
import {
  EXTENDED_ICON_NAMES,
  getAppIcon,
  subscribeAppIcons,
  type ExtendedIconName,
  getExtendedIcons,
  subscribeExtendedIcons,
} from "./icon-registry";
import {
  OpenAIArchiveIcon,
  OpenAIArrowUpIcon,
  OpenAIBoltIcon,
  OpenAIChatComposeIcon,
  OpenAIChatIcon,
  OpenAIChatTripleDotsIcon,
  OpenAICheckCircleIcon,
  OpenAICheckIcon,
  OpenAIChevronDownIcon,
  OpenAIChevronLeftIcon,
  OpenAIChevronRightIcon,
  OpenAICircleDashedIcon,
  OpenAICircleQuestionIcon,
  OpenAICodeIcon,
  OpenAICompassIcon,
  OpenAIComposeEditSquareIcon,
  OpenAICopyIcon,
  OpenAIDotsHorizontalIcon,
  OpenAIDownloadIcon,
  OpenAIEditPencilIcon,
  OpenAIEmptyCircleIcon,
  OpenAIExclamationMarkCircleIcon,
  OpenAIFilterIcon,
  OpenAIFolderIcon,
  OpenAIFolderOpenIcon,
  OpenAIFolderPlusAddIcon,
  OpenAIFolderSharedIcon,
  OpenAIFolderSharedOpenIcon,
  OpenAIFolderStuffedIcon,
  OpenAIFoldersIcon,
  OpenAIInfoIcon,
  OpenAIMinusCircleIcon,
  OpenAINodesIcon,
  OpenAIRobotIcon,
  OpenAISearchIcon,
  OpenAISettingsIcon,
  OpenAISettingsSliderIcon,
  OpenAISuitcaseIcon,
  OpenAITasksIcon,
  OpenAITerminalIcon,
  OpenAIToolsIcon,
  OpenAITrashIcon,
  OpenAIUserAddIcon,
  OpenAIWarningIcon,
  OpenAIWidgetAddIcon,
  OpenAIXCircleIcon,
  OpenAIXIcon,
} from "./icon-openai-core";

const CORE_ICON_MAP = {
  AlertCircle: OpenAIExclamationMarkCircleIcon,
  AlertTriangle: OpenAIWarningIcon,
  Archive: OpenAIArchiveIcon,
  Bot: OpenAIRobotIcon,
  Bug: Bug01Icon,
  Check: OpenAICheckIcon,
  ChevronDown: OpenAIChevronDownIcon,
  ChevronLeft: OpenAIChevronLeftIcon,
  ChevronRight: OpenAIChevronRightIcon,
  Circle: OpenAIEmptyCircleIcon,
  CircleCheck: OpenAICheckCircleIcon,
  CircleQuestion: OpenAICircleQuestionIcon,
  CircleX: OpenAIXCircleIcon,
  ClosePluginPane: OpenAIXIcon,
  CloseThreadPane: OpenAIXIcon,
  Code: OpenAICodeIcon,
  ComputerTerminal01: OpenAITerminalIcon,
  Copy: OpenAICopyIcon,
  Download: OpenAIDownloadIcon,
  Edit: OpenAIEditPencilIcon,
  FilterHorizontal: OpenAIFilterIcon,
  Folder: OpenAIFolderIcon,
  FolderExport: OpenAIFolderSharedOpenIcon,
  FolderGit: OpenAIFoldersIcon,
  FolderPlus: OpenAIFolderPlusAddIcon,
  FolderSync: OpenAIFolderSharedIcon,
  FolderUnknown: OpenAIFolderStuffedIcon,
  Folder02: OpenAIFolderOpenIcon,
  Info: OpenAIInfoIcon,
  ListTodo: OpenAITasksIcon,
  Loading: OpenAICircleDashedIcon,
  MessageQuestion: OpenAIChatTripleDotsIcon,
  MessageCirclePlus: OpenAIChatComposeIcon,
  MessageSquarePlus: OpenAIComposeEditSquareIcon,
  MessageSquare: OpenAIChatIcon,
  MoreHorizontal: OpenAIDotsHorizontalIcon,
  PanelLeft: SidebarLeftIcon,
  Search: OpenAISearchIcon,
  SectionAdd: OpenAIWidgetAddIcon,
  Send: OpenAIArrowUpIcon,
  Settings: OpenAISettingsIcon,
  SlidersHorizontal: OpenAISettingsSliderIcon,
  Spinner: OpenAICircleDashedIcon,
  Target: OpenAICompassIcon,
  Terminal: OpenAITerminalIcon,
  Toolbox: OpenAIToolsIcon,
  ToolCase: OpenAISuitcaseIcon,
  Trash2: OpenAITrashIcon,
  Unavailable: OpenAIMinusCircleIcon,
  UserRoundPlus: OpenAIUserAddIcon,
  Workflow: OpenAINodesIcon,
  X: OpenAIXIcon,
  Zap: OpenAIBoltIcon,
} as const satisfies Record<string, IconSvgElement>;

type CoreIconName = keyof typeof CORE_ICON_MAP;

export type BuiltinIconName = CoreIconName | ExtendedIconName;
export type IconName = string;

const CORE_ICON_NAMES = Object.keys(CORE_ICON_MAP) as readonly CoreIconName[];

export const ICON_NAMES: readonly BuiltinIconName[] = [
  ...CORE_ICON_NAMES,
  ...EXTENDED_ICON_NAMES,
];

const CORE_ICON_LOOKUP: Readonly<Record<string, IconSvgElement | undefined>> =
  CORE_ICON_MAP;

let extendedIconsLoad: Promise<void> | null = null;

export function preloadExtendedIcons(): Promise<void> {
  if (getExtendedIcons() !== null) return Promise.resolve();
  extendedIconsLoad ??= import("./icon-extended").then(
    () => undefined,
    (error: unknown) => {
      extendedIconsLoad = null;
      throw error;
    },
  );
  return extendedIconsLoad;
}

const EMPTY_ICON: IconSvgElement = [];

export interface IconProps {
  name: IconName;
  fallback?: string;
  className?: string;
  style?: CSSProperties;
  "aria-hidden"?: boolean | "true" | "false";
  "aria-label"?: string;
}

const ICON_NAME_SET: ReadonlySet<string> = new Set(ICON_NAMES);
const IconAncestors = createContext<readonly string[]>([]);

export function isBuiltinIconName(name: string): name is BuiltinIconName {
  return ICON_NAME_SET.has(name);
}

class IconErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function Icon({ name, fallback = "Zap", ...props }: IconProps) {
  const ancestors = useContext(IconAncestors);
  const custom = useSyncExternalStore(
    subscribeAppIcons,
    () => getAppIcon(name),
    () => getAppIcon(name),
  );
  const fallbackCustom = useSyncExternalStore(
    subscribeAppIcons,
    () => getAppIcon(fallback),
    () => getAppIcon(fallback),
  );
  const requestedExists = custom !== undefined || isBuiltinIconName(name);
  const resolved = requestedExists ? name : fallback;
  const definition = requestedExists ? custom : fallbackCustom;
  const CustomIcon = definition?.component;
  if (ancestors.includes(resolved)) {
    return (
      <BuiltinIcon
        name={isBuiltinIconName(resolved) ? resolved : "Zap"}
        {...props}
      />
    );
  }
  if (CustomIcon !== undefined && definition !== undefined) {
    return (
      <IconAncestors.Provider value={[...ancestors, resolved]}>
        <IconErrorBoundary
          key={definition.key}
          fallback={<BuiltinIcon name="Zap" {...props} />}
        >
          <span
            className={cn("inline-flex size-6 shrink-0", props.className)}
            style={props.style}
            aria-hidden={props["aria-hidden"]}
            aria-label={props["aria-label"]}
            role={props["aria-label"] ? "img" : undefined}
            data-icon={resolved}
            data-icon-root=""
          >
            <CustomIcon className="size-full" />
          </span>
        </IconErrorBoundary>
      </IconAncestors.Provider>
    );
  }
  return (
    <BuiltinIcon
      name={isBuiltinIconName(resolved) ? resolved : "Zap"}
      {...props}
    />
  );
}

function BuiltinIcon({
  name,
  className,
  style,
  "aria-hidden": ariaHidden,
  "aria-label": ariaLabel,
}: IconProps) {
  const coreIcon = CORE_ICON_LOOKUP[name];
  if (coreIcon !== undefined) {
    return (
      <HugeiconsIcon
        icon={coreIcon}
        className={cn(className)}
        style={style}
        aria-hidden={ariaHidden}
        aria-label={ariaLabel}
        data-icon={name}
        data-icon-root=""
      />
    );
  }
  return (
    <ExtendedIcon
      name={name}
      className={className}
      style={style}
      aria-hidden={ariaHidden}
      aria-label={ariaLabel}
    />
  );
}

function ExtendedIcon({
  name,
  className,
  style,
  "aria-hidden": ariaHidden,
  "aria-label": ariaLabel,
}: IconProps) {
  const extendedIcons: Readonly<
    Record<string, IconSvgElement | undefined>
  > | null = useSyncExternalStore(
    subscribeExtendedIcons,
    getExtendedIcons,
    getExtendedIcons,
  );
  const icon = extendedIcons?.[name];
  if (icon === undefined) {
    void preloadExtendedIcons().catch(() => undefined);
  }
  return (
    <HugeiconsIcon
      icon={icon ?? EMPTY_ICON}
      className={cn(className)}
      style={style}
      aria-hidden={ariaHidden}
      aria-label={ariaLabel}
      data-icon={name}
      data-icon-root=""
      data-icon-pending={icon === undefined ? "" : undefined}
    />
  );
}
