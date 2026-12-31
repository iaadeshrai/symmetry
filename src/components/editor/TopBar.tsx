import React, { useState } from 'react';
import {
  AlignBottom,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignLeftSimple,
  AlignRightSimple,
  AlignTop,
  Download,
  Eye,
  Undo2,
  Redo2,
  Maximize2,
  Home,
  Sun,
  Moon,
  RotateCcw,
  Settings,
  UserCircle,
  Plus,
  Scissors,
  Layers,
  FlipHorizontal2,
  FlipVertical2,
  Magnet,
  Wrench,
} from '../icons';
import { motion } from 'framer-motion';
import type { InsertMode, StudioMode } from '../../types/symmetry';
import { UI_LABELS } from '../../i18n/labels';
import { useSymmetryStore } from '../../state/useSymmetryStore';
import { SymmetryMark } from '../home/SymmetryMark';
import { DraggableBox } from './DraggableBox';

/** Exact 5 Studio Mode icons copied verbatim from user's uploaded Figma SVG */
const MODE_DEFS: { id: StudioMode; title: string; icon: React.ReactNode }[] = [
  {
    id: 'sketch',
    title: '1. Sketching',
    icon: (
      <svg viewBox="163 73.5 24 24" className="w-[21px] h-[21px] fill-current">
        <path d="M186.781 83.4693C186.711 83.3996 186.628 83.3443 186.537 83.3065C186.446 83.2688 186.349 83.2493 186.25 83.2493C186.151 83.2493 186.054 83.2688 185.963 83.3065C185.872 83.3443 185.789 83.3996 185.719 83.4693L181 88.1896L173.06 80.2499L177.781 75.5306C177.85 75.4609 177.906 75.3781 177.943 75.2871C177.981 75.1961 178 75.0985 178 74.9999C178 74.9014 177.981 74.8038 177.943 74.7128C177.906 74.6217 177.85 74.539 177.781 74.4693C177.711 74.3996 177.628 74.3443 177.537 74.3066C177.446 74.2689 177.349 74.2495 177.25 74.2495C177.151 74.2495 177.054 74.2689 176.963 74.3066C176.872 74.3443 176.789 74.3996 176.719 74.4693L172 79.1896C171.773 79.4166 171.625 79.7104 171.577 80.0278C171.53 80.3452 171.585 80.6695 171.736 80.9531L169.75 82.9396C169.469 83.2209 169.311 83.6023 169.311 83.9999C169.311 84.3976 169.469 84.779 169.75 85.0602L170.19 85.4999L164.719 90.9693C164.629 91.0597 164.563 91.1718 164.528 91.2948C164.493 91.4178 164.49 91.5478 164.52 91.6722C164.549 91.7967 164.61 91.9116 164.696 92.006C164.782 92.1004 164.891 92.1711 165.013 92.2115L171.763 94.4615C171.839 94.4872 171.919 94.5001 172 94.4999C172.099 94.5 172.196 94.4807 172.287 94.443C172.378 94.4054 172.461 94.3502 172.531 94.2806L175.75 91.0602L176.19 91.4999C176.471 91.781 176.852 91.9389 177.25 91.9389C177.648 91.9389 178.029 91.781 178.31 91.4999L180.296 89.5143C180.58 89.6649 180.904 89.7205 181.222 89.6729C181.539 89.6253 181.833 89.4771 182.06 89.2499L186.781 84.5306C186.85 84.4609 186.906 84.3782 186.943 84.2871C186.981 84.1961 187.001 84.0985 187.001 83.9999C187.001 83.9014 186.981 83.8038 186.943 83.7127C186.906 83.6217 186.85 83.539 186.781 83.4693ZM177.25 90.4396L170.81 83.9999L172.75 82.0602L179.19 88.4999L177.25 90.4396Z" />
      </svg>
    ),
  },
  {
    id: 'vector',
    title: '2. Vector',
    icon: (
      <svg viewBox="219 73.5 24 24" className="w-[21px] h-[21px] fill-current">
        <path d="M239.719 87.0375C239.167 84.8714 237.83 82.9873 235.969 81.75H241.5C241.699 81.75 241.89 81.671 242.03 81.5304C242.171 81.3897 242.25 81.1989 242.25 81C242.25 80.8011 242.171 80.6103 242.03 80.4697C241.89 80.329 241.699 80.25 241.5 80.25H233.906C233.741 79.6047 233.366 79.0327 232.84 78.6243C232.313 78.2158 231.666 77.9941 231 77.9941C230.334 77.9941 229.687 78.2158 229.16 78.6243C228.634 79.0327 228.259 79.6047 228.094 80.25H220.5C220.301 80.25 220.11 80.329 219.97 80.4697C219.829 80.6103 219.75 80.8011 219.75 81C219.75 81.1989 219.829 81.3897 219.97 81.5304C220.11 81.671 220.301 81.75 220.5 81.75H226.031C224.17 82.9873 222.833 84.8714 222.281 87.0375C221.747 87.1223 221.245 87.3501 220.83 87.6966C220.414 88.0432 220.1 88.4957 219.921 89.0062C219.742 89.5167 219.704 90.0662 219.811 90.5965C219.919 91.1268 220.168 91.6181 220.532 92.0185C220.896 92.4188 221.361 92.7133 221.879 92.8707C222.396 93.0281 222.947 93.0426 223.472 92.9126C223.997 92.7826 224.478 92.5129 224.862 92.1322C225.247 91.7515 225.521 91.2739 225.656 90.75H236.344C236.479 91.2739 236.753 91.7515 237.138 92.1322C237.522 92.5129 238.003 92.7826 238.528 92.9126C239.053 93.0426 239.604 93.0281 240.121 92.8707C240.639 92.7133 241.104 92.4188 241.468 92.0185C241.832 91.6181 242.081 91.1268 242.189 90.5965C242.296 90.0662 242.258 89.5167 242.079 89.0062C241.9 88.4957 241.586 88.0432 241.17 87.6966C240.755 87.3501 240.253 87.1223 239.719 87.0375ZM222.75 91.5C222.453 91.5 222.163 91.412 221.917 91.2472C221.67 91.0824 221.478 90.8481 221.364 90.574C221.251 90.3 221.221 89.9984 221.279 89.7074C221.337 89.4164 221.48 89.1491 221.689 88.9394C221.899 88.7296 222.166 88.5867 222.457 88.5288C222.748 88.471 223.05 88.5007 223.324 88.6142C223.598 88.7277 223.832 88.92 223.997 89.1667C224.162 89.4133 224.25 89.7034 224.25 90C224.25 90.3978 224.092 90.7794 223.811 91.0607C223.529 91.342 223.148 91.5 222.75 91.5ZM231 79.5C231.297 79.5 231.587 79.588 231.833 79.7528C232.08 79.9176 232.272 80.1519 232.386 80.426C232.499 80.7001 232.529 81.0017 232.471 81.2927C232.413 81.5836 232.27 81.8509 232.061 82.0607C231.851 82.2705 231.584 82.4133 231.293 82.4712C231.002 82.5291 230.7 82.4994 230.426 82.3858C230.152 82.2723 229.918 82.0801 229.753 81.8334C229.588 81.5867 229.5 81.2967 229.5 81C229.5 80.6022 229.658 80.2207 229.939 79.9394C230.221 79.6581 230.602 79.5 231 79.5ZM239.25 91.5C238.953 91.5 238.663 91.412 238.417 91.2472C238.17 91.0824 237.978 90.8481 237.864 90.574C237.751 90.3 237.721 89.9984 237.779 89.7074C237.837 89.4164 237.98 89.1491 238.189 88.9394C238.399 88.7296 238.666 88.5867 238.957 88.5288C239.248 88.471 239.55 88.5007 239.824 88.6142C240.098 88.7277 240.332 88.92 240.497 89.1667C240.662 89.4133 240.75 89.7034 240.75 90C240.75 90.3978 240.592 90.7794 240.311 91.0607C240.029 91.342 239.648 91.5 239.25 91.5Z" />
      </svg>
    ),
  },
  {
    id: 'pixel',
    title: '3. Pixel View',
    icon: (
      <svg viewBox="275 73.5 24 24" className="w-[21px] h-[21px] fill-current">
        <path d="M287 75.75C285.072 75.75 283.187 76.3218 281.583 77.3932C279.98 78.4645 278.73 79.9873 277.992 81.7688C277.254 83.5504 277.061 85.5108 277.437 87.4021C277.814 89.2934 278.742 91.0307 280.106 92.3943C281.469 93.7579 283.207 94.6865 285.098 95.0627C286.989 95.4389 288.95 95.2458 290.731 94.5078C292.513 93.7699 294.035 92.5202 295.107 90.9168C296.178 89.3134 296.75 87.4284 296.75 85.5C296.747 82.915 295.719 80.4366 293.891 78.6087C292.063 76.7808 289.585 75.7527 287 75.75ZM292.118 79.9688C292.267 79.8371 292.462 79.7701 292.661 79.7824C292.859 79.7947 293.045 79.8853 293.176 80.0344C293.913 80.8658 294.474 81.8374 294.826 82.8909C294.889 83.0797 294.875 83.2857 294.786 83.4638C294.697 83.6419 294.542 83.7775 294.353 83.8406C294.164 83.9038 293.958 83.8894 293.78 83.8006C293.602 83.7118 293.466 83.5559 293.403 83.3672C293.116 82.5027 292.657 81.7054 292.053 81.0234C291.923 80.8747 291.856 80.6803 291.868 80.4828C291.88 80.2852 291.97 80.1004 292.118 79.9688ZM281.882 91.0359C281.733 91.1676 281.538 91.2346 281.339 91.2223C281.141 91.21 280.955 91.1193 280.824 90.9703C280.087 90.1389 279.526 89.1673 279.174 88.1138C279.111 87.925 279.125 87.719 279.214 87.5409C279.303 87.3628 279.458 87.2272 279.647 87.1641C279.836 87.1009 280.042 87.1153 280.22 87.2041C280.398 87.2929 280.534 87.4488 280.597 87.6375C280.884 88.5003 281.344 89.296 281.947 89.9766C282.012 90.0503 282.062 90.1363 282.095 90.2295C282.127 90.3227 282.14 90.4213 282.134 90.5197C282.128 90.618 282.103 90.7143 282.06 90.8029C282.016 90.8915 281.956 90.9707 281.882 91.0359ZM281.947 81.0234C281.343 81.7054 280.884 82.5027 280.597 83.3672C280.566 83.4606 280.516 83.547 280.452 83.6214C280.387 83.6957 280.308 83.7566 280.22 83.8006C280.132 83.8446 280.036 83.8707 279.938 83.8776C279.839 83.8845 279.741 83.8719 279.647 83.8406C279.554 83.8094 279.467 83.76 279.393 83.6953C279.319 83.6307 279.258 83.552 279.214 83.4638C279.17 83.3756 279.144 83.2797 279.137 83.1814C279.13 83.0831 279.142 82.9844 279.174 82.8909C279.526 81.8374 280.087 80.8658 280.824 80.0344C280.956 79.8852 281.141 79.7945 281.34 79.7822C281.539 79.7699 281.734 79.837 281.883 79.9688C282.032 80.1005 282.123 80.2862 282.135 80.4848C282.148 80.6835 282.081 80.8789 281.949 81.0281L281.947 81.0234ZM288.649 93.5859C287.561 93.8084 286.439 93.8084 285.351 93.5859C285.158 93.5447 284.988 93.4289 284.88 93.2637C284.772 93.0984 284.733 92.897 284.772 92.7033C284.812 92.5097 284.926 92.3393 285.09 92.2293C285.254 92.1193 285.455 92.0786 285.649 92.1159C286.541 92.2978 287.46 92.2978 288.351 92.1159C288.545 92.0786 288.746 92.1193 288.91 92.2293C289.074 92.3393 289.188 92.5097 289.228 92.7033C289.267 92.897 289.228 93.0984 289.12 93.2637C289.012 93.4289 288.842 93.5447 288.649 93.5859ZM289.235 78.3047C289.2 78.4734 289.107 78.6248 288.973 78.7334C288.84 78.842 288.672 78.9012 288.5 78.9009C288.45 78.9011 288.399 78.896 288.35 78.8859C287.459 78.7041 286.54 78.7041 285.648 78.8859C285.551 78.9066 285.451 78.9078 285.354 78.8896C285.256 78.8713 285.163 78.834 285.081 78.7796C284.998 78.7253 284.926 78.655 284.871 78.573C284.815 78.4909 284.776 78.3986 284.757 78.3015C284.737 78.2043 284.737 78.1043 284.756 78.007C284.775 77.9098 284.814 77.8173 284.869 77.735C284.924 77.6526 284.995 77.582 285.077 77.5273C285.16 77.4725 285.253 77.4347 285.35 77.4159C286.438 77.1937 287.56 77.1937 288.648 77.4159C288.745 77.4354 288.837 77.4737 288.918 77.5287C289 77.5837 289.07 77.6542 289.125 77.7363C289.179 77.8185 289.217 77.9105 289.236 78.0072C289.255 78.1039 289.255 78.2034 289.235 78.3V78.3047ZM294.826 88.1184C294.474 89.172 293.913 90.1436 293.176 90.975C293.111 91.0489 293.032 91.1092 292.943 91.1524C292.855 91.1957 292.759 91.2211 292.66 91.2272C292.562 91.2333 292.463 91.22 292.37 91.188C292.277 91.1559 292.191 91.1059 292.117 91.0406C292.043 90.9754 291.983 90.8962 291.939 90.8077C291.896 90.7191 291.871 90.6229 291.865 90.5245C291.859 90.4262 291.872 90.3275 291.904 90.2343C291.936 90.1411 291.986 90.0551 292.051 89.9813C292.655 89.3007 293.114 88.505 293.401 87.6422C293.464 87.4535 293.6 87.2976 293.778 87.2088C293.956 87.12 294.162 87.1056 294.351 87.1688C294.54 87.2319 294.696 87.3674 294.784 87.5455C294.873 87.7236 294.888 87.9297 294.824 88.1184H294.826Z" />
      </svg>
    ),
  },
  {
    id: 'retouch',
    title: '4. Retouching for Image',
    icon: (
      <svg viewBox="331 73.5 24 24" className="w-[21px] h-[21px] fill-current">
        <path d="M340.024 76.9688C339.976 76.7768 340.005 76.5733 340.106 76.4027C340.207 76.2322 340.371 76.1084 340.562 76.0585C342.161 75.6462 343.839 75.6462 345.437 76.0585C345.615 76.1039 345.769 76.2123 345.872 76.3635C345.975 76.5147 346.019 76.6982 345.995 76.8796C345.972 77.0609 345.884 77.2276 345.747 77.3483C345.609 77.469 345.433 77.5355 345.25 77.5351C345.187 77.5348 345.124 77.5266 345.062 77.5107C343.71 77.1614 342.29 77.1614 340.937 77.5107C340.842 77.5352 340.743 77.5406 340.645 77.5266C340.547 77.5126 340.453 77.4795 340.369 77.4292C340.284 77.3789 340.21 77.3123 340.151 77.2333C340.092 77.1543 340.049 77.0644 340.024 76.9688ZM334.127 83.8126C334.221 83.839 334.321 83.8464 334.418 83.8344C334.516 83.8224 334.611 83.7913 334.696 83.7428C334.782 83.6943 334.858 83.6294 334.918 83.5518C334.979 83.4742 335.024 83.3853 335.05 83.2904C335.424 81.9447 336.134 80.716 337.112 79.7195C337.243 79.576 337.313 79.3875 337.307 79.1936C337.302 78.9997 337.221 78.8155 337.083 78.6796C336.945 78.5438 336.759 78.4668 336.565 78.4649C336.371 78.463 336.184 78.5363 336.043 78.6695C334.887 79.8469 334.048 81.2984 333.605 82.8882C333.579 82.9831 333.571 83.0824 333.583 83.1802C333.595 83.278 333.626 83.3726 333.674 83.4584C333.723 83.5443 333.788 83.6198 333.865 83.6805C333.943 83.7413 334.032 83.7862 334.127 83.8126ZM350.949 83.2913C351.002 83.483 351.129 83.6458 351.303 83.7437C351.476 83.8416 351.681 83.8667 351.872 83.8135C352.064 83.7603 352.227 83.6331 352.325 83.46C352.423 83.2868 352.448 83.0818 352.395 82.8901C351.952 81.3002 351.114 79.8487 349.957 78.6713C349.888 78.6011 349.806 78.5452 349.715 78.5067C349.625 78.4682 349.527 78.448 349.429 78.4472C349.33 78.4464 349.232 78.465 349.141 78.5019C349.05 78.5388 348.967 78.5934 348.896 78.6624C348.826 78.7315 348.77 78.8137 348.732 78.9044C348.693 78.9951 348.673 79.0925 348.672 79.191C348.671 79.2895 348.69 79.3872 348.727 79.4785C348.764 79.5698 348.818 79.653 348.887 79.7232C349.866 80.7193 350.575 81.9473 350.949 83.2923V83.2913ZM351.874 87.1876C351.779 87.1612 351.68 87.1539 351.582 87.1659C351.484 87.178 351.39 87.2092 351.304 87.2577C351.218 87.3063 351.143 87.3713 351.082 87.4491C351.022 87.5268 350.977 87.6157 350.951 87.7107C350.615 88.9211 350.005 90.0381 349.17 90.976C348.623 90.1851 347.929 89.5071 347.125 88.9792C347.057 88.9339 346.975 88.9122 346.894 88.9174C346.812 88.9227 346.734 88.9546 346.672 89.0082C345.653 89.8899 344.351 90.3752 343.003 90.3752C341.656 90.3752 340.353 89.8899 339.334 89.0082C339.272 88.9543 339.194 88.9223 339.112 88.9171C339.03 88.9118 338.949 88.9336 338.881 88.9792C338.072 89.4999 337.371 90.1723 336.818 90.9592C335.99 90.0239 335.387 88.9123 335.053 87.7088C335 87.5171 334.872 87.3544 334.699 87.2565C334.526 87.1586 334.321 87.1334 334.129 87.1867C333.938 87.2399 333.775 87.3671 333.677 87.5402C333.579 87.7134 333.554 87.9184 333.607 88.1101C334.18 90.1614 335.409 91.9688 337.106 93.2563C338.802 94.5438 340.874 95.2408 343.004 95.2408C345.134 95.2408 347.205 94.5438 348.902 93.2563C350.598 91.9688 351.827 90.1614 352.4 88.1101C352.426 88.015 352.434 87.9157 352.421 87.8178C352.409 87.7199 352.378 87.6254 352.329 87.5397C352.28 87.4541 352.215 87.3788 352.137 87.3184C352.059 87.258 351.97 87.2135 351.874 87.1876ZM343 88.8751C343.816 88.8751 344.613 88.6332 345.292 88.1799C345.97 87.7266 346.499 87.0824 346.811 86.3287C347.123 85.5749 347.205 84.7455 347.046 83.9453C346.887 83.1452 346.494 82.4102 345.917 81.8333C345.34 81.2564 344.605 80.8635 343.805 80.7044C343.005 80.5452 342.175 80.6269 341.421 80.9391C340.668 81.2513 340.023 81.78 339.57 82.4584C339.117 83.1367 338.875 83.9342 338.875 84.7501C338.876 85.8437 339.311 86.8922 340.085 87.6655C340.858 88.4389 341.906 88.8739 343 88.8751Z" />
      </svg>
    ),
  },
  {
    id: 'layout',
    title: '5. Layout for Text',
    icon: (
      <svg viewBox="387 73.5 24 24" className="w-[21px] h-[21px] fill-current">
        <path d="M407.25 77.25H390.75C390.352 77.25 389.971 77.408 389.689 77.6893C389.408 77.9706 389.25 78.3522 389.25 78.75V92.25C389.25 92.6478 389.408 93.0294 389.689 93.3107C389.971 93.592 390.352 93.75 390.75 93.75H407.25C407.648 93.75 408.029 93.592 408.311 93.3107C408.592 93.0294 408.75 92.6478 408.75 92.25V78.75C408.75 78.3522 408.592 77.9706 408.311 77.6893C408.029 77.408 407.648 77.25 407.25 77.25ZM390.75 78.75H407.25V82.5H390.75V78.75ZM407.25 92.25H397.5V84H407.25V92.25Z" />
      </svg>
    ),
  },
];

export const TopBar: React.FC = () => {
  const {
    docs,
    activeDocId,
    mode,
    setMode,
    theme,
    language,
    toggleTheme,
    viewport,
    setViewport,
    resetViewport,
    closeToHome,
    undo,
    redo,
    historyIndex,
    history,
    openPanel,
    setSettingsOpen,
    setProfileOpen,
    setRefPanelOpen,
    refPanelOpen,
    setNewDocOpen,
    toggleFullscreenUi,
    selectedLayerId,
    alignSelectedLayer,
    flipSelectedLayer,
    moveLayerOrder,
    groupSelectedLayer,
    applyBooleanOp,
    insertMode,
    setInsertMode,
    symmetryGuide,
    setSymmetryGuide,
    floats,
    setFloatOffset,
    resetFloats,
  } = useSymmetryStore();

  const labels = UI_LABELS[language];

  const [menuOpen, setMenuOpen] = useState(false);
  const [snapOpen, setSnapOpen] = useState(false);
  const [alignOpen, setAlignOpen] = useState(false);
  const doc = docs.find((d) => d.id === activeDocId);

  return (
    <header className="fixed top-3 inset-x-3 z-40 flex items-center justify-between gap-2 pointer-events-none safe-top">
      {/* Left: Exact 3-Capsule SVG Frame (Orb + 5-Mode Pill + Detached Tools Pill) */}
      <DraggableBox
        offset={floats.topBar}
        onChange={(p) => setFloatOffset('topBar', p)}
        className="relative flex items-center gap-2 min-w-0 pointer-events-auto"
      >
        {/* 1. Circular App Mark Orb */}
        <button
          onClick={closeToHome}
          title="Back to Document Hub"
          className="sym-glass-frame w-11 h-11 sm:w-12 sm:h-12 shrink-0 rounded-full flex items-center justify-center hover:scale-[1.03] transition active:scale-95"
        >
          <SymmetryMark size={23} />
        </button>

        {/* 2. Icon-Only 5-Mode Floating Pill */}
        <nav
          aria-label="Studio Modes"
          className="sym-glass-frame h-11 sm:h-12 rounded-full p-1 flex items-center gap-0.5 shrink-0"
        >
          {MODE_DEFS.map((m) => {
            const active =
              mode === m.id ||
              (m.id === 'layout' && mode === 'typography');
            return (
              <motion.button
                key={m.id}
                layout
                whileTap={{ scale: 0.92 }}
                onClick={() => setMode(m.id)}
                title={m.title}
                aria-label={labels.modes[m.id]}
                className={`relative h-9 w-10 sm:h-10 sm:w-11 rounded-full flex items-center justify-center transition-colors duration-200 ${
                  active
                    ? 'text-[#0d0f12]'
                    : 'sym-frame-icon hover:bg-black/5'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="symActiveModePill"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="sym-active-mint absolute inset-0 rounded-full -z-10"
                  />
                )}
                {m.icon}
              </motion.button>
            );
          })}
        </nav>

        {/* 3. Detached Tools + Magnet Snapping Pill (Affinity Studio style: Wrench + Magnet) */}
        <div className="sym-glass-frame h-11 sm:h-12 rounded-full p-1 flex items-center gap-0.5 shrink-0">
          <button
            onClick={() => { setMenuOpen((v) => !v); setSnapOpen(false); setAlignOpen(false); }}
            title="Tools, Booleans & Document Menu"
            className={`h-9 w-9 sm:h-10 sm:w-10 rounded-full flex items-center justify-center transition active:scale-95 ${
              menuOpen ? 'sym-active-mint' : 'sym-frame-icon hover:bg-black/5'
            }`}
          >
            <Wrench className="w-[19px] h-[19px]" />
          </button>
          <button
            onClick={() => { setSnapOpen((v) => !v); setMenuOpen(false); setAlignOpen(false); }}
            title="Snapping, Arrange, Guides & Symmetry"
            className={`h-9 w-9 sm:h-10 sm:w-10 rounded-full flex items-center justify-center transition active:scale-95 ${
              snapOpen || viewport.snapEnabled ? 'sym-active-mint' : 'sym-frame-icon hover:bg-black/5'
            }`}
          >
            <Magnet className="w-[19px] h-[19px]" />
          </button>
        </div>

        {/* Dedicated Magnet Popover: Snap, Arrange & Flip, Grid/Guides/Bleed & Symmetry Guide */}
        {snapOpen && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute top-[56px] left-[160px] sm:left-[268px] w-[268px] max-h-[calc(100vh-80px)] overflow-y-auto sym-scroll-none sym-panel rounded-[22px] p-3 space-y-2.5 animate-sym-pop z-50 text-[11px]"
          >
            {/* Header + Master Snap Toggle */}
            <div className="px-1 pb-2 border-b border-black/10 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[12px] font-semibold truncate">{doc?.title}</div>
                <div className="text-[9.5px] font-mono opacity-60">
                  {doc?.width}×{doc?.height}px · {doc?.colorSpace}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewport({ snapEnabled: !viewport.snapEnabled })}
                title="Toggle Magnetic Snapping"
                className={`h-7 px-2.5 rounded-full flex items-center gap-1 text-[10px] font-semibold shrink-0 transition ${
                  viewport.snapEnabled ? 'sym-brush-active' : 'sym-brush-cat'
                }`}
              >
                <Magnet className="w-3.5 h-3.5" /> Snap
              </button>
            </div>

            {/* Arrange & Flip */}
            <div className="space-y-1.5">
              <div className="text-[9.5px] uppercase tracking-wider opacity-55 px-1">Arrange & Flip</div>
              <div className="grid grid-cols-5 gap-1">
                {([
                  ['front', 'Front'],
                  ['up', 'Fwd'],
                  ['down', 'Back'],
                  ['back', 'Bot'],
                ] as const).map(([dir, lbl]) => (
                  <button
                    key={dir}
                    disabled={!selectedLayerId}
                    onClick={() => moveLayerOrder(selectedLayerId!, dir)}
                    className="h-7 rounded-full sym-brush-cat text-[9.5px] font-medium disabled:opacity-35 transition"
                  >
                    {lbl}
                  </button>
                ))}
                <button
                  disabled={!selectedLayerId}
                  onClick={() => groupSelectedLayer()}
                  className="h-7 rounded-full sym-brush-active text-[9.5px] font-semibold disabled:opacity-35 transition"
                >
                  Grp
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  disabled={!selectedLayerId}
                  onClick={() => flipSelectedLayer('x')}
                  className="h-7 rounded-full sym-brush-cat text-[10px] font-medium flex items-center justify-center gap-1.5 disabled:opacity-35 transition"
                >
                  <FlipHorizontal2 className="w-3.5 h-3.5" /> Flip H
                </button>
                <button
                  disabled={!selectedLayerId}
                  onClick={() => flipSelectedLayer('y')}
                  className="h-7 rounded-full sym-brush-cat text-[10px] font-medium flex items-center justify-center gap-1.5 disabled:opacity-35 transition"
                >
                  <FlipVertical2 className="w-3.5 h-3.5" /> Flip V
                </button>
              </div>
            </div>

            {/* Guides, Grid, Bleed & Symmetry */}
            <div className="border-t border-black/10 pt-2 space-y-1">
              {[
                { label: 'Show Grid Overlay', key: 'showGrid' as const },
                { label: 'Curved Text Guides', key: 'showGuides' as const },
                { label: 'Print Bleed (3mm)', key: 'showBleed' as const },
              ].map((opt) => (
                <label key={opt.key} className="flex items-center justify-between px-2 py-1 rounded-full hover:bg-black/5 cursor-pointer">
                  <span>{opt.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(viewport[opt.key])}
                    onChange={(e) => setViewport({ [opt.key]: e.target.checked })}
                    style={{ accentColor: 'var(--sym-primary)' }}
                    className="w-3.5 h-3.5"
                  />
                </label>
              ))}
              <div className="pt-1 space-y-1">
                <div className="text-[9.5px] uppercase tracking-wider opacity-55 px-1">Symmetry Guide</div>
                <div className="grid grid-cols-4 gap-1">
                  {([
                    ['none', 'Off'],
                    ['vertical', 'V'],
                    ['horizontal', 'H'],
                    ['quad', '4×'],
                  ] as const).map(([id, lbl]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSymmetryGuide(id)}
                      className={`h-6 rounded-full text-[10px] font-medium transition ${
                        symmetryGuide === id ? 'sym-brush-active' : 'sym-brush-cat'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Wrench Tools & Document Popover */}
        {menuOpen && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute top-[56px] left-[56px] sm:left-[210px] w-[268px] max-h-[calc(100vh-80px)] overflow-y-auto sym-scroll-none sym-panel rounded-[22px] p-3 space-y-2.5 animate-sym-pop z-50 text-[11px]"
          >
            {/* Active Document Info */}
            <div className="px-1 pb-2 border-b border-black/10">
              <div className="text-[12px] font-semibold truncate">{doc?.title}</div>
              <div className="text-[9.5px] font-mono opacity-60">
                {doc?.width}×{doc?.height}px · {doc?.colorSpace}
              </div>
            </div>

            {/* Vector Booleans */}
            {mode === 'vector' && (
              <div className="space-y-1.5">
                <div className="text-[9.5px] uppercase tracking-wider opacity-55 px-1">Geometry (Boolean)</div>
                <div className="grid grid-cols-5 gap-1">
                  {([
                    ['add', 'Add'],
                    ['subtract', 'Sub'],
                    ['intersect', 'Int'],
                    ['xor', 'Xor'],
                    ['divide', 'Div'],
                  ] as const).map(([op, lbl]) => (
                    <button
                      key={op}
                      disabled={!selectedLayerId}
                      onClick={() => applyBooleanOp(op)}
                      className="h-7 rounded-full sym-brush-cat text-[9.5px] font-medium disabled:opacity-35 transition"
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Insertion Modes */}
            {(mode === 'vector' || mode === 'layout') && (
              <div className="space-y-1.5">
                <div className="text-[9.5px] uppercase tracking-wider opacity-55 px-1">Insertion Mode</div>
                <div className="grid grid-cols-3 gap-1">
                  {([
                    ['behind', 'Behind'],
                    ['top', 'Top'],
                    ['inside', 'Inside'],
                  ] as [InsertMode, string][]).map(([id, lbl]) => (
                    <button
                      key={id}
                      onClick={() => setInsertMode(id)}
                      className={`h-7 rounded-full text-[10px] font-medium transition ${
                        insertMode === id ? 'sym-brush-active' : 'sym-brush-cat'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Document Actions */}
            <div className="pt-0.5 space-y-0.5">
              <button
                onClick={() => { setRefPanelOpen(!refPanelOpen); setMenuOpen(false); }}
                className="w-full h-7 px-2.5 rounded-full text-left hover:bg-black/5 flex items-center gap-2 font-medium"
              >
                <Maximize2 className="w-3.5 h-3.5" /> Reference & Navigator
              </button>
              <button
                onClick={() => { openPanel('brushes'); setMenuOpen(false); }}
                className="w-full h-7 px-2.5 rounded-full text-left hover:bg-black/5 flex items-center gap-2 font-medium"
              >
                <Wrench className="w-3.5 h-3.5" /> Open Brushes Library
              </button>
              <button
                onClick={() => { closeToHome(); setMenuOpen(false); }}
                className="w-full h-7 px-2.5 rounded-full text-left hover:bg-black/5 flex items-center gap-2"
              >
                <Home className="w-3.5 h-3.5" /> Document Hub
              </button>
              <button
                onClick={() => { setNewDocOpen(true); setMenuOpen(false); }}
                className="w-full h-7 px-2.5 rounded-full text-left hover:bg-black/5 flex items-center gap-2"
              >
                <Plus className="w-3.5 h-3.5" /> New Artboard
              </button>
              <button
                onClick={() => { openPanel('create'); setMenuOpen(false); }}
                className="w-full h-7 px-2.5 rounded-full text-left hover:bg-black/5 flex items-center gap-2"
              >
                <Layers className="w-3.5 h-3.5" /> Create & Pages
              </button>
              <button
                onClick={() => { openPanel('slice'); setMenuOpen(false); }}
                className="w-full h-7 px-2.5 rounded-full text-left hover:bg-black/5 flex items-center gap-2"
              >
                <Scissors className="w-3.5 h-3.5" /> Slice & Batch Export
              </button>
              <button
                onClick={() => { resetViewport(0.56); setMenuOpen(false); }}
                className="w-full h-7 px-2.5 rounded-full text-left hover:bg-black/5 flex items-center gap-2"
              >
                <Maximize2 className="w-3.5 h-3.5" /> Fit to Screen
              </button>
              <button
                onClick={() => { resetFloats(); setMenuOpen(false); }}
                className="w-full h-7 px-2.5 rounded-full text-left hover:bg-black/5 flex items-center gap-2"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Tool Positions
              </button>
              <button
                onClick={() => { openPanel('export'); setMenuOpen(false); }}
                className="w-full h-7 px-2.5 rounded-full text-left hover:bg-black/5 flex items-center gap-2"
              >
                <Download className="w-3.5 h-3.5" /> Import / Export
              </button>
            </div>
          </div>
        )}
      </DraggableBox>

      {/* Right: Sleek Deduplicated Utility Capsule */}
      <div className="relative flex items-center gap-1.5 pointer-events-auto shrink-0">
        <div className="sym-glass-frame h-10 sm:h-11 rounded-full px-1 sm:px-1.5 flex items-center gap-0.5">
          <button
            onClick={undo}
            disabled={historyIndex <= 0}
            title="Undo (Ctrl+Z)"
            className="w-8 h-8 rounded-full hidden sm:flex items-center justify-center sym-frame-icon hover:bg-black/5 disabled:opacity-30 transition"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={redo}
            disabled={historyIndex >= history.length - 1}
            title="Redo (Ctrl+Shift+Z)"
            className="w-8 h-8 rounded-full hidden sm:flex items-center justify-center sym-frame-icon hover:bg-black/5 disabled:opacity-30 transition"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => { setAlignOpen((v) => !v); setMenuOpen(false); setSnapOpen(false); }}
            title="Align Selected Layer"
            disabled={!selectedLayerId}
            className={`w-8 h-8 rounded-full hidden md:flex items-center justify-center disabled:opacity-35 transition ${
              alignOpen ? 'sym-active-mint' : 'sym-frame-icon hover:bg-black/5'
            }`}
          >
            <AlignLeftSimple className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={toggleFullscreenUi}
            title="Clean Fullscreen Preview (Hide UI)"
            className="w-8 h-8 rounded-full flex items-center justify-center sym-frame-icon hover:bg-black/5 transition"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to Day (Light Glass)' : 'Switch to Night (Dark Glass)'}
            className="w-8 h-8 rounded-full flex items-center justify-center sym-frame-icon hover:bg-black/5 transition"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
          <div className="w-px h-4 bg-current opacity-15 mx-0.5 hidden sm:block" />
          <button
            onClick={() => setProfileOpen(true)}
            title={labels.profile}
            className="w-8 h-8 rounded-full flex items-center justify-center sym-frame-icon hover:bg-black/5 transition"
          >
            <UserCircle className="w-4 h-4" />
          </button>
          <button
            onClick={() => setSettingsOpen(true)}
            title={labels.settings}
            className="w-8 h-8 rounded-full flex items-center justify-center sym-frame-icon hover:bg-black/5 transition"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

        {/* Align Popover */}
        {alignOpen && selectedLayerId && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute top-[52px] right-12 sym-panel rounded-full p-1.5 flex items-center gap-0.5 animate-sym-pop z-50"
          >
            {(
              [
                ['left', 'Align Left', <AlignLeftSimple className="w-3.5 h-3.5" />],
                ['centerX', 'Align Center H', <AlignCenterHorizontal className="w-3.5 h-3.5" />],
                ['right', 'Align Right', <AlignRightSimple className="w-3.5 h-3.5" />],
                ['top', 'Align Top', <AlignTop className="w-3.5 h-3.5" />],
                ['centerY', 'Align Middle V', <AlignCenterVertical className="w-3.5 h-3.5" />],
                ['bottom', 'Align Bottom', <AlignBottom className="w-3.5 h-3.5" />],
              ] as const
            ).map(([dir, title, icon]) => (
              <button
                key={dir}
                title={title}
                onClick={() => { alignSelectedLayer(dir); setAlignOpen(false); }}
                className="w-7 h-7 rounded-full hover:bg-[#58EEFF] hover:!text-[#0d0f12] flex items-center justify-center transition"
              >
                {icon}
              </button>
            ))}
          </div>
        )}
      </div>
    </header>
  );
};
