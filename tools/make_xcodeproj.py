#!/usr/bin/env python3
"""Writes ios/GLITCH.xcodeproj. Every .swift file in ios/GLITCH is added by itself."""
from pathlib import Path
R = Path(__file__).resolve().parent.parent / 'ios'
VERSION = '1.0'
swift = sorted(p.name for p in (R / 'GLITCH').glob('*.swift'))
res = [('Assets.xcassets', 'folder.assetcatalog'), ('AppIcon.icon', 'folder.iconcomposer.icon'), ('www', 'folder')]
n = iter(range(1, 999)); uid = lambda: f'61C7A0000000000000{next(n):06X}'
refs, builds, src, rs = [], [], [], []
for name, kind in [(s, 'sourcecode.swift') for s in swift] + res:
    f, b = uid(), uid(); refs.append((f, name)); (src if kind == 'sourcecode.swift' else rs).append((b, name))
    builds.append(f'\t\t{b} /* {name} */ = {{isa = PBXBuildFile; fileRef = {f}; }};\n\t\t{f} /* {name} */ = {{isa = PBXFileReference; lastKnownFileType = {kind}; path = "{name}"; sourceTree = "<group>"; }};')
P, T, APP, MAIN, GRP, PRD, SRC, RES, FRW, CLP, CLT, PD, PR, TD, TR = (uid() for _ in range(15))
common = 'CLANG_ENABLE_MODULES = YES; SWIFT_VERSION = 5.0; IPHONEOS_DEPLOYMENT_TARGET = 17.0; SDKROOT = iphoneos; TARGETED_DEVICE_FAMILY = "1,2"; ALWAYS_SEARCH_USER_PATHS = NO; ENABLE_USER_SCRIPT_SANDBOXING = YES; SWIFT_EMIT_LOC_STRINGS = NO;'
target = f'''PRODUCT_NAME = GLITCH; PRODUCT_BUNDLE_IDENTIFIER = app.glitch.editor; MARKETING_VERSION = {VERSION}; CURRENT_PROJECT_VERSION = 1; ASSETCATALOG_COMPILER_APPICON_NAME = AppIcon; GENERATE_INFOPLIST_FILE = YES; CODE_SIGN_STYLE = Automatic; LD_RUNPATH_SEARCH_PATHS = "$(inherited) @executable_path/Frameworks"; INFOPLIST_FILE = "GLITCH-Info.plist"; INFOPLIST_KEY_CFBundleDisplayName = GLITCH; INFOPLIST_KEY_UILaunchScreen_Generation = NO; INFOPLIST_KEY_UIApplicationSceneManifest_Generation = YES; INFOPLIST_KEY_UIRequiresFullScreen = YES; INFOPLIST_KEY_UISupportedInterfaceOrientations_iPhone = UIInterfaceOrientationPortrait; INFOPLIST_KEY_UISupportedInterfaceOrientations_iPad = "UIInterfaceOrientationPortrait UIInterfaceOrientationPortraitUpsideDown UIInterfaceOrientationLandscapeLeft UIInterfaceOrientationLandscapeRight"; INFOPLIST_KEY_NSPhotoLibraryAddUsageDescription = "GLITCH saves your finished videos to Photos."; INFOPLIST_KEY_LSApplicationCategoryType = "public.app-category.photo-video"; INFOPLIST_KEY_ITSAppUsesNonExemptEncryption = NO; ENABLE_PREVIEWS = NO; SWIFT_STRICT_CONCURRENCY = minimal;'''
q = lambda l: ''.join(f'\t\t\t\t{i} /* {t} */,\n' for i, t in l)
out = f'''// !$*UTF8*$!
{{
	archiveVersion = 1;
	classes = {{}};
	objectVersion = 77;
	objects = {{
{chr(10).join(builds)}
		{APP} /* GLITCH.app */ = {{isa = PBXFileReference; explicitFileType = wrapper.application; includeInIndex = 0; path = GLITCH.app; sourceTree = BUILT_PRODUCTS_DIR; }};
		{MAIN} = {{isa = PBXGroup; children = ({GRP}, {PRD}); sourceTree = "<group>"; }};
		{GRP} /* GLITCH */ = {{isa = PBXGroup; children = (
{q(refs)}			); path = GLITCH; sourceTree = "<group>"; }};
		{PRD} /* Products */ = {{isa = PBXGroup; children = ({APP}); name = Products; sourceTree = "<group>"; }};
		{SRC} = {{isa = PBXSourcesBuildPhase; buildActionMask = 2147483647; files = (
{q(src)}			); runOnlyForDeploymentPostprocessing = 0; }};
		{RES} = {{isa = PBXResourcesBuildPhase; buildActionMask = 2147483647; files = (
{q(rs)}			); runOnlyForDeploymentPostprocessing = 0; }};
		{FRW} = {{isa = PBXFrameworksBuildPhase; buildActionMask = 2147483647; files = (); runOnlyForDeploymentPostprocessing = 0; }};
		{T} /* GLITCH */ = {{isa = PBXNativeTarget; buildConfigurationList = {CLT}; buildPhases = ({SRC}, {FRW}, {RES}); buildRules = (); dependencies = (); name = GLITCH; productName = GLITCH; productReference = {APP}; productType = "com.apple.product-type.application"; }};
		{P} = {{isa = PBXProject; attributes = {{BuildIndependentTargetsInParallel = 1; LastUpgradeCheck = 2600; }}; buildConfigurationList = {CLP}; developmentRegion = en; hasScannedForEncodings = 0; knownRegions = (en, Base); mainGroup = {MAIN}; productRefGroup = {PRD}; projectDirPath = ""; projectRoot = ""; targets = ({T}); }};
		{PD} = {{isa = XCBuildConfiguration; buildSettings = {{{common} ONLY_ACTIVE_ARCH = YES; SWIFT_OPTIMIZATION_LEVEL = "-Onone"; SWIFT_ACTIVE_COMPILATION_CONDITIONS = DEBUG; ENABLE_TESTABILITY = YES; }}; name = Debug; }};
		{PR} = {{isa = XCBuildConfiguration; buildSettings = {{{common} SWIFT_OPTIMIZATION_LEVEL = "-O"; SWIFT_COMPILATION_MODE = wholemodule; VALIDATE_PRODUCT = YES; }}; name = Release; }};
		{TD} = {{isa = XCBuildConfiguration; buildSettings = {{{target}}}; name = Debug; }};
		{TR} = {{isa = XCBuildConfiguration; buildSettings = {{{target}}}; name = Release; }};
		{CLP} = {{isa = XCConfigurationList; buildConfigurations = ({PD}, {PR}); defaultConfigurationIsVisible = 0; defaultConfigurationName = Release; }};
		{CLT} = {{isa = XCConfigurationList; buildConfigurations = ({TD}, {TR}); defaultConfigurationIsVisible = 0; defaultConfigurationName = Release; }};
	}};
	rootObject = {P};
}}
'''
(R / 'GLITCH.xcodeproj').mkdir(exist_ok=True); (R / 'GLITCH.xcodeproj/project.pbxproj').write_text(out)
print('wrote project with', len(swift), 'Swift files')
