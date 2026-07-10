export function AuthIllustration() {
  return (
    <div className="hidden lg:flex flex-col flex-1 bg-nexora-green-light m-4 rounded-[40px] items-center justify-center relative overflow-hidden">
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-40">
        <div className="absolute top-[10%] w-[500px] h-[300px]">
          <div className="absolute top-10 left-20 w-32 h-32 border-4 border-[#94CC94] rounded-full" />
          <div className="absolute top-0 left-40 w-40 h-40 border-4 border-[#94CC94] rounded-full" />
          <div className="absolute top-5 right-24 w-36 h-36 border-4 border-[#94CC94] rounded-full" />
          <div className="absolute top-20 right-10 w-28 h-28 border-4 border-[#94CC94] rounded-full" />
        </div>
      </div>

      <div className="relative z-10 flex flex-col items-center px-6">
        <div className="w-[400px] max-w-full h-72 relative mb-16 flex justify-center items-end pb-8">
          <div className="w-48 h-32 bg-[#9ACD9A] rounded-[40px] rounded-b-none absolute bottom-12 z-10 flex items-center justify-center shadow-sm border-2 border-black">
            <svg className="w-12 h-12 text-white fill-current opacity-90 mt-2" viewBox="0 0 24 24">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          </div>

          <div className="w-20 h-24 bg-gray-900 rounded-t-[40px] rounded-b-xl absolute bottom-[140px] z-20 flex flex-col items-center pt-2 border-2 border-black">
            <div className="w-16 h-16 bg-white rounded-full mt-2 flex items-center justify-center border-2 border-black">
              <div className="flex gap-3">
                <div className="w-2 h-1 bg-gray-900 rounded-full" />
                <div className="w-2 h-1 bg-gray-900 rounded-full" />
              </div>
            </div>
          </div>

          <div className="w-64 h-16 bg-white border-2 border-black rounded-[40px] absolute bottom-6 z-20 shadow-sm flex items-center justify-center overflow-hidden">
            <div className="w-full h-1 bg-gray-200 mt-2" />
          </div>

          <div className="w-16 h-8 bg-[#9ACD9A] border-2 border-black rounded-full absolute bottom-24 left-16 z-0 -rotate-45" />
          <div className="w-16 h-8 bg-[#9ACD9A] border-2 border-black rounded-full absolute bottom-24 right-16 z-0 rotate-45" />

          <div className="absolute top-10 left-0 w-16 h-16 bg-[#B5E0B5] rounded-full border border-gray-300 flex justify-center items-center shadow-sm">
            <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center border border-gray-400">
              <div className="flex gap-1.5">
                <div className="w-1.5 h-1.5 bg-gray-800 rounded-full" />
                <div className="w-1.5 h-1.5 bg-gray-800 rounded-full" />
              </div>
            </div>
          </div>

          <div className="absolute top-32 -right-4 w-16 h-16 bg-white rounded-full border border-gray-300 flex justify-center items-center shadow-sm">
            <div className="w-10 h-10 bg-gray-900 rounded-full flex items-center justify-center overflow-hidden">
              <div className="w-full h-full bg-gray-800 mt-4 rounded-full" />
            </div>
          </div>

          <div className="absolute bottom-8 left-[-40px] w-52 bg-white rounded-3xl p-6 shadow-xl border border-gray-200 z-30">
            <h4 className="font-bold text-gray-900 mb-1 text-[15px]">Nexora Design</h4>
            <p className="text-sm text-gray-400 mb-6 font-semibold">10 Task</p>
            <div className="flex justify-between items-center">
              <div className="px-4 py-1 bg-white border border-gray-300 rounded-full text-xs font-bold text-gray-700">
                Design
              </div>
              <div className="relative w-10 h-10 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                  <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#E5E7EB" strokeWidth="3.5" />
                  <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#68A168" strokeWidth="3.5" strokeDasharray="84, 100" />
                </svg>
                <span className="absolute text-[9px] font-bold text-gray-800">84%</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-2 mb-10">
          <div className="w-2.5 h-2.5 rounded-full bg-gray-300" />
          <div className="w-7 h-2.5 rounded-full bg-black" />
        </div>

        <h2 className="text-[28px] font-medium text-center text-gray-900 max-w-sm leading-[1.3]">
          Make your work easier and organized with <span className="font-extrabold">Nexora</span>
        </h2>
      </div>
    </div>
  );
}
