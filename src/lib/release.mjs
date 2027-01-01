// The stable RTOK release that the install section describes. Before changing it, check that the
// release has every file below: https://github.com/pyrlyn/rtok/releases
export const version = '0.21.0';

const file = suffix => `rtok-v${version}-${suffix}`;
export const files = {
  macos: file('macosArm64.tar.gz'),
  linux: file('linuxX64.tar.gz'),
  windows: file('mingwX64.tar.gz'),
  deb: file('linuxX64.deb'),
  rpm: file('linuxX64.rpm'),
};
export const miseUse = archive => `mise use 'github:pyrlyn/rtok[asset_pattern=${archive}]@${version}'`;
