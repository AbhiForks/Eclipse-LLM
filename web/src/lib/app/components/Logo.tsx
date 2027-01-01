"use client";

import "@/lib/app/components/styles.css";
import { Text } from "@opal/components";
import { useTranslations } from "next-intl";
import { useSettings } from "@/lib/settings/hooks";
import { DEFAULT_LOGO_SIZE_PX } from "@/lib/constants";
import { Section } from "@opal/layouts";
import { cn } from "@opal/utils";
import { IconProps } from "@opal/types";

export type LogoProps = IconProps;

/** The size of the custom logo, read by `.app-logo` in styles.css. */
function logoSizeVar(px: number): Record<`--${string}`, string> {
  return { "--app-logo-size": `${px}px` };
}

/** The Eclipse mark, used wherever upstream rendered the Onyx mark. */
function EclipseMark({ size, className, style }: LogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      role="img"
      aria-label="Eclipse"
      className={className}
      style={style}
    >
      <circle cx="16" cy="16" r="13" stroke="currentColor" strokeWidth="2" />
      <circle cx="21" cy="13" r="8" fill="var(--background-tint-00)" />
      <circle
        cx="21"
        cy="13"
        r="8"
        stroke="currentColor"
        strokeWidth="2"
        strokeDasharray="38 14"
        strokeLinecap="round"
        transform="rotate(35 21 13)"
      />
    </svg>
  );
}

/**
 * The app mark alone: the uploaded custom logo when one is set, the Eclipse
 * mark otherwise. Shaped like an Opal icon, so it fits any `icon` slot and
 * honours the size or style the slot passes.
 */
export function Logo({ size, className, style }: LogoProps) {
  const t = useTranslations("common");
  const resolvedSize = size ?? DEFAULT_LOGO_SIZE_PX;
  const { logoUrl } = useSettings();

  if (!logoUrl) {
    return (
      <EclipseMark
        size={resolvedSize}
        className={cn("shrink-0", className)}
        style={style}
      />
    );
  }

  return (
    <div
      className={cn("app-logo", className)}
      style={{ ...logoSizeVar(resolvedSize), ...style }}
    >
      <img alt={t("logo.image.alt")} src={logoUrl} />
    </div>
  );
}

export interface FoldableLogoProps extends LogoProps {
  folded?: boolean;
}

/**
 * The sidebar's brand block: the mark, and when unfolded the application
 * name and the "powered by" line beside it, per the enterprise display style.
 */
export function FoldableLogo({ folded, size, className }: FoldableLogoProps) {
  const t = useTranslations("common");
  const resolvedSize = size ?? DEFAULT_LOGO_SIZE_PX;
  const { enterprise, logoUrl, hide_onyx_branding, isLoading } = useSettings();
  const logoDisplayStyle = enterprise?.logo_display_style;
  const applicationName = enterprise?.application_name;

  const logo = <Logo size={resolvedSize} className={className} />;

  const renderNameAndPoweredBy = (opts: {
    includeLogo: boolean;
    includeName: boolean;
  }) => {
    return (
      <div className="flex min-w-0 gap-2">
        {opts.includeLogo && logo}
        {!folded && (
          <div className="flex flex-1 flex-col -mt-0.5">
            {opts.includeName && (
              <Text
                maxLines={1}
                overflowTooltip
                as="p"
                textPosition="text-start"
                font="heading-section"
                color="text-05"
              >
                {applicationName ?? ""}
              </Text>
            )}
            {/* Wait for settings so a hidden tagline never flashes. */}
            {!isLoading && !hide_onyx_branding && (
              <Text font="secondary-body" color="text-03" maxLines={1}>
                {t("logo.poweredBy.label")}
              </Text>
            )}
          </div>
        )}
      </div>
    );
  };

  if (!applicationName) {
    if (folded) return <Logo size={resolvedSize} className={className} />;
    if (!logoUrl) {
      return (
        <Section
          flexDirection="row"
          alignItems="center"
          justifyContent="start"
          gap={2}
          width="fit"
          height="fit"
        >
          <EclipseMark size={resolvedSize} className={className} />
          <Text as="p" font="heading-section" color="text-05">
            Eclipse
          </Text>
        </Section>
      );
    }
    return (
      <Section
        flexDirection="row"
        alignItems="center"
        justifyContent="start"
        gap={2}
        width="fit"
        height="fit"
      >
        <Logo size={resolvedSize} className={className} />
        <Text as="p" font="heading-section" color="text-05">
          Eclipse
        </Text>
      </Section>
    );
  }

  return renderNameAndPoweredBy({
    includeLogo: logoDisplayStyle !== "name_only",
    includeName: logoDisplayStyle !== "logo_only",
  });
}

/**
 * The sidebar's logo mark: the workspace's custom logo, or the Eclipse mark.
 * Renders nothing when a workspace with a custom name shows the name only.
 */
export function SidebarLogoMark({ size }: { size: number }) {
  const { enterprise } = useSettings();
  if (
    enterprise?.application_name &&
    enterprise.logo_display_style === "name_only"
  ) {
    return null;
  }
  return <Logo size={size} />;
}

/**
 * The sidebar's wordmark, beside the mark: the custom name, which overrides
 * the Eclipse wordmark, with the "Powered by" line unless Eclipse branding is
 * hidden. Without a custom name, the Eclipse wordmark.
 */
export function SidebarWordmark({ size: _size }: { size: number }) {
  const t = useTranslations("common");
  const { enterprise, hide_onyx_branding, isLoading } = useSettings();
  const logoDisplayStyle = enterprise?.logo_display_style;
  const applicationName = enterprise?.application_name;

  if (!applicationName) {
    return (
      <Text
        maxLines={1}
        overflowTooltip
        as="p"
        textPosition="text-start"
        font="heading-section"
        color="text-05"
      >
        Eclipse
      </Text>
    );
  }

  return (
    <Section
      flexDirection="column"
      alignItems="start"
      justifyContent="start"
      gap={0}
      height="fit"
      className="min-w-0 flex-1"
    >
      {logoDisplayStyle !== "logo_only" && (
        <Text
          maxLines={1}
          overflowTooltip
          as="p"
          textPosition="text-start"
          font="heading-section"
          color="text-05"
        >
          {applicationName}
        </Text>
      )}
      {/* Wait for settings so a hidden tagline never flashes. */}
      {!isLoading && !hide_onyx_branding && (
        <Text font="secondary-body" color="text-03" maxLines={1}>
          {t("logo.poweredBy.label")}
        </Text>
      )}
    </Section>
  );
}
