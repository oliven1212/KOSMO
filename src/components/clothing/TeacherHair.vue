<template>
    <!-- Brown hair with pigtails, from the teacher drawing (193x290).
        The transform scales it to Kosmo's coordinates (viewBox 0 0 244 320) -->
    <g id="teacherHair" fill="none" transform="translate(17 -0.15) scale(1.105)">
        <!-- Everything except Kosmo's head. The ellipse is the head from Kosmo.vue, converted to this group's coordinates,
            so the pigtails stop at the edge of the head instead of covering the face -->
        <clipPath id="teacherHairOutsideHead">
            <path
                clip-rule="evenodd"
                d="M-50 -50H250V350H-50Z M34.725 91.84A61.78 55.988 0 1 0 158.285 91.84A61.78 55.988 0 1 0 34.725 91.84Z"
            />
        </clipPath>
        <g clip-path="url(#teacherHairOutsideHead)"><!-- Pigtails -->
            <path d="M42.46 96.6665C23.16 103.111 15.44 119.222 19.3 145C21.8733 159.178 27.02 164.978 34.74 162.4C30.88 144.355 36.0266 128.244 50.18 114.067L42.46 96.6665Z" fill="#744931"/>
            <path d="M150.54 96.6665C169.84 103.111 177.56 119.222 173.7 145C171.127 159.178 165.98 164.978 158.26 162.4C162.12 144.355 156.973 128.244 142.82 114.067L150.54 96.6665Z" fill="#744931"/>
        </g>
        <path d="M36.6699 85.0664C36.6699 48.9776 56.6133 30.9331 96.4999 30.9331C136.387 30.9331 156.33 48.9776 156.33 85.0664C148.61 68.3109 138.96 60.5776 127.38 61.8664C118.373 52.8442 108.08 51.5553 96.4999 57.9998C84.9199 51.5553 74.6266 52.8442 65.6199 61.8664C54.0399 60.5776 44.3899 68.3109 36.6699 85.0664Z" fill="#744931"/>
    </g>
</template>
