import React from 'react';
import { LumenCta } from '@designcodeio/threeui/components/LumenCta';
import '@designcodeio/threeui/style.css';
import { useTheme } from '../../context/ThemeContext';

export interface ThreeUiCtaProps {
  label?: string;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
  fullWidth?: boolean;
  className?: string;
}

/**
 * Frosted Obsidian Glass AI CTA button in Dark & Animated themes;
 * pure brushed Liquid Silver Chrome button in Light theme.
 */
export const GlassAiButton: React.FC<ThreeUiCtaProps> = ({
  label = 'Sign In',
  onClick,
  disabled = false,
  type = 'button',
  fullWidth = false,
  className = '',
}) => {
  const { theme } = useTheme();
  const isWhite = theme === 'light';

  return (
    <div
      className={`shader-frame ${isWhite ? 'shader-frame--silver' : 'shader-frame--glass'} ${
        fullWidth ? 'shader-frame--full' : ''
      } ${className}`}
    >
      <LumenCta
        label={label}
        onClick={onClick}
        variant={isWhite ? 'ghost' : 'primary'}
        mode={isWhite ? 'light' : 'dark'}
        ring={false}
        saturation={isWhite ? 0 : 1}
        hue={0}
        brightness={1}
        disabled={disabled}
        type={type}
      />
    </div>
  );
};

/**
 * Sign-Up CTA button backed by @designcodeio/threeui inside `.shader-frame`.
 * Uses GlassAi styling in Dark & Animated modes, and brushed Silver Metallic in Light mode.
 */
export const GetStartedButton: React.FC<ThreeUiCtaProps> = ({
  label = 'Get Started',
  onClick,
  disabled = false,
  type = 'button',
  fullWidth = false,
  className = '',
}) => {
  return (
    <GlassAiButton
      label={label}
      onClick={onClick}
      disabled={disabled}
      type={type}
      fullWidth={fullWidth}
      className={className}
    />
  );
};
