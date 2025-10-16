import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator } from '../input-otp';

describe('InputOTP', () => {
  describe('InputOTP Root', () => {
    it('should render input otp', () => {
      const { container } = render(
        <InputOTP maxLength={6}>
          <InputOTPGroup>
            <InputOTPSlot index={0} />
          </InputOTPGroup>
        </InputOTP>
      );
      expect(container.querySelector('input')).toBeInTheDocument();
    });

    it('should handle maxLength prop', () => {
      const { container } = render(
        <InputOTP maxLength={4}>
          <InputOTPGroup>
            <InputOTPSlot index={0} />
          </InputOTPGroup>
        </InputOTP>
      );
      expect(container.querySelector('input')).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      const { container } = render(
        <InputOTP maxLength={6} className="custom-otp">
          <InputOTPGroup>
            <InputOTPSlot index={0} />
          </InputOTPGroup>
        </InputOTP>
      );
      expect(container.querySelector('.custom-otp')).toBeInTheDocument();
    });

    it('should apply containerClassName', () => {
      const { container } = render(
        <InputOTP maxLength={6} containerClassName="custom-container">
          <InputOTPGroup>
            <InputOTPSlot index={0} />
          </InputOTPGroup>
        </InputOTP>
      );
      expect(container.querySelector('.custom-container')).toBeInTheDocument();
    });

    it('should handle disabled state', () => {
      const { container } = render(
        <InputOTP maxLength={6} disabled>
          <InputOTPGroup>
            <InputOTPSlot index={0} />
          </InputOTPGroup>
        </InputOTP>
      );
      expect(container.querySelector('input')).toBeDisabled();
    });
  });

  describe('InputOTPGroup', () => {
    it('should render group', () => {
      const { container } = render(
        <InputOTP maxLength={6}>
          <InputOTPGroup>
            <InputOTPSlot index={0} />
            <InputOTPSlot index={1} />
          </InputOTPGroup>
        </InputOTP>
      );
      expect(container).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      const { container } = render(
        <InputOTP maxLength={6}>
          <InputOTPGroup className="custom-group">
            <InputOTPSlot index={0} />
          </InputOTPGroup>
        </InputOTP>
      );
      expect(container.querySelector('.custom-group')).toBeInTheDocument();
    });
  });

  describe('InputOTPSlot', () => {
    it('should render slot', () => {
      const { container } = render(
        <InputOTP maxLength={6}>
          <InputOTPGroup>
            <InputOTPSlot index={0} />
          </InputOTPGroup>
        </InputOTP>
      );
      expect(container).toBeInTheDocument();
    });

    it('should render multiple slots', () => {
      const { container } = render(
        <InputOTP maxLength={6}>
          <InputOTPGroup>
            <InputOTPSlot index={0} />
            <InputOTPSlot index={1} />
            <InputOTPSlot index={2} />
          </InputOTPGroup>
        </InputOTP>
      );
      expect(container).toBeInTheDocument();
    });

    it('should apply custom className', () => {
      const { container } = render(
        <InputOTP maxLength={6}>
          <InputOTPGroup>
            <InputOTPSlot index={0} className="custom-slot" />
          </InputOTPGroup>
        </InputOTP>
      );
      expect(container.querySelector('.custom-slot')).toBeInTheDocument();
    });
  });

  describe('InputOTPSeparator', () => {
    it('should render separator', () => {
      const { container } = render(
        <InputOTP maxLength={6}>
          <InputOTPGroup>
            <InputOTPSlot index={0} />
          </InputOTPGroup>
          <InputOTPSeparator />
          <InputOTPGroup>
            <InputOTPSlot index={1} />
          </InputOTPGroup>
        </InputOTP>
      );
      expect(container.querySelector('[role="separator"]')).toBeInTheDocument();
    });
  });

  describe('Integration', () => {
    it('should render complete OTP input', () => {
      const { container } = render(
        <InputOTP maxLength={6}>
          <InputOTPGroup>
            <InputOTPSlot index={0} />
            <InputOTPSlot index={1} />
            <InputOTPSlot index={2} />
          </InputOTPGroup>
          <InputOTPSeparator />
          <InputOTPGroup>
            <InputOTPSlot index={3} />
            <InputOTPSlot index={4} />
            <InputOTPSlot index={5} />
          </InputOTPGroup>
        </InputOTP>
      );

      expect(container.querySelector('input')).toBeInTheDocument();
      expect(container.querySelector('[role="separator"]')).toBeInTheDocument();
    });

    it('should handle value prop', () => {
      const { container } = render(
        <InputOTP maxLength={6} value="123456">
          <InputOTPGroup>
            <InputOTPSlot index={0} />
            <InputOTPSlot index={1} />
            <InputOTPSlot index={2} />
          </InputOTPGroup>
        </InputOTP>
      );
      expect(container.querySelector('input')).toHaveValue('123456');
    });
  });
});
