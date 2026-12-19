import PropTypes from 'prop-types';

/**
 * شعار هندسي هادئ (نجمة ثمانية إسلامية - ربع الحزب)
 * بديل راقي عن إيموجي المسجد النابض.
 */
export default function BrandLogo({ size = 36, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="8"
        y="8"
        width="24"
        height="24"
        rx="3"
        stroke="currentColor"
        strokeWidth="2"
        className="text-accent"
      />
      <rect
        x="8"
        y="8"
        width="24"
        height="24"
        rx="3"
        transform="rotate(45 20 20)"
        stroke="currentColor"
        strokeWidth="2"
        className="text-accent"
      />
      <circle cx="20" cy="20" r="4.5" fill="currentColor" className="text-accent" />
    </svg>
  );
}

BrandLogo.propTypes = {
  size: PropTypes.number,
  className: PropTypes.string
};
