import React from 'react';

export const CrimsonAtmosphere: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 pointer-events-none overflow-hidden transition-colors duration-300 ease-out bg-[#FAF6F6] dark:bg-[#0D0000]"
    >
      {/* Uploaded ribbed crimson-and-black texture reference */}
      <img
        src="/assets/aistudio/360_F_2177790990_4YFBVhuVFNrn9X7eA9mAq8QduAaH1D8d_d186c985.jpg"
        alt=""
        className="w-full h-full object-cover object-center scale-105 select-none transition-opacity duration-300 ease-out opacity-[0.05] dark:opacity-38"
      />

      {/* Dark Mode tonal atmosphere (#170000 / #690000 / #AA0000) */}
      <div className="absolute inset-0 opacity-0 dark:opacity-100 transition-opacity duration-300 ease-out">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 80% 60% at 55% 42%, rgba(170, 0, 0, 0.14) 0%, rgba(23, 0, 0, 0.78) 55%, rgba(13, 0, 0, 0.96) 100%)',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0D0000]/80 via-transparent to-[#170000]/95" />
      </div>

      {/* Light Mode alabaster & warm crimson atmosphere */}
      <div className="absolute inset-0 opacity-100 dark:opacity-0 transition-opacity duration-300 ease-out">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 85% 60% at 60% 18%, rgba(170, 0, 0, 0.065) 0%, rgba(250, 246, 246, 0.88) 58%, rgba(250, 246, 246, 0.98) 100%)',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#FAF6F6]/70 via-transparent to-[#F3EAEA]/85" />
      </div>
    </div>
  );
};
