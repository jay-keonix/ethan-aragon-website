
/* ==================================
   ETHAN ARAGON - LIVE SHOWS DATA
   ================================== */

window.SK_SHOWS = [

    // NOVEMBER 24 PERFORMANCE
    {
        title: "BIRTHDAY CELEBRATION // THE GUITAR MERCHANT",
        date: "NOV 24, 2026",

        description:
            "A look back at Ethan Aragon's November 24th performance at The Guitar Merchant, celebrating his 22nd birthday.",

        // Paste the actual Instagram post URL here
        // Leave empty until you have the link
        instagram: "https://www.instagram.com/p/DgIfsBwG6Ea/?utm_source=ig_web_copy_link&dmpr=MzRlODBiNWFlZA==&avpt=MzRlODBiNWFlZA==",

        photos: [
            "images/shows/nov24-1.jpg",
            "images/shows/nov24-2.jpg",
            "images/shows/nov24-3.jpg"
        ]
    },


    // UPCOMING SHOW
    {
        title: "TBD // TBD",
        date: "TBA",

        description:
            "More live shows are on the way. Stay tuned for upcoming performances and announcements.",

        // No Instagram post yet
        instagram: "https://www.instagram.com/ethanaragonmusic/",

        photos: [
            "images/shows/placeholder.jpg"
        ]
    }

];


/* ==================================
   PREPARE DATA FOR THE PSP
   ================================== */

// Each photo remembers which show it belongs to.

window.SK_WORKS = window.SK_SHOWS.flatMap(
    function (show, showIndex) {

        return show.photos.map(function (photo, photoIndex) {

            return {
                title: show.title,
                sub: show.description,
                year: show.date,

                img: photo,
                link: show.instagram,

                showIndex: showIndex,
                photoIndex: photoIndex
            };

        });

    }
);
