const { connectToDatabase, sql } = require("./src/config/azureConfig");
const { BlobServiceClient } = require("@azure/storage-blob");
const https = require("https");
require("dotenv").config();

// Helper to download an image as buffer
function downloadImage(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode !== 200) {
        reject(new Error(`Failed to download image: Status Code ${res.statusCode}`));
        return;
      }
      const chunks = [];
      res.on("data", (chunk) => chunks.push(chunk));
      res.on("end", () => resolve(Buffer.concat(chunks)));
    }).on("error", (err) => reject(err));
  });
}

// Helper to upload a buffer to Azure Blob Storage
async function uploadToBlob(buffer, blobName) {
  const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
  if (!connectionString) {
    console.warn("  Azure Storage Connection String is missing. Skipping blob upload.");
    return null;
  }
  
  try {
    const blobServiceClient = BlobServiceClient.fromConnectionString(connectionString);
    const containerName = "scoutpuls-media";
    const containerClient = blobServiceClient.getContainerClient(containerName);
    
    // Ensure container exists and is publicly accessible for reads
    await containerClient.createIfNotExists({ access: "container" });
    
    const blockBlobClient = containerClient.getBlockBlobClient(blobName);
    await blockBlobClient.upload(buffer, buffer.length, {
      blobHTTPHeaders: { blobContentType: "image/png" }
    });
    
    return blockBlobClient.url;
  } catch (error) {
    console.error(`  Error uploading ${blobName} to blob:`, error.message);
    return null;
  }
}

// Complete list of 54 Sri Lankan Scout badges and awards
const SRI_LANKA_BADGES = [
  // 1. Core Milestone Badges (The Progressive Pathway)
  {
    id: 1,
    name: "Membership Badge (සාමාජික පදක්කම)",
    description: "First rank. Covers promise, law, salute, sign, knots (Reef, Clove Hitch, Bowline), and Baden-Powell history.",
    category: "Milestone",
    iconName: "membership_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/scout-sign.png"
  },
  {
    id: 2,
    name: "Scout Award (බාලදක්ෂ ප්‍රධානය)",
    description: "Baseline outdoor rank. Covers campcraft, simple pioneering, map reading, basic first aid, and outdoor camping.",
    category: "Milestone",
    iconName: "scout_award.png",
    defaultIcon: "https://img.icons8.com/color/96/camping-tent.png"
  },
  {
    id: 3,
    name: "Chief Commissioner's Award (ප්‍රධාන කොමසාරිස් ප්‍රධානය)",
    description: "Intermediate rank. Requires advanced pioneering structures, service projects, environmental projects, and initial badges.",
    category: "Milestone",
    iconName: "chief_commissioner_award.png",
    defaultIcon: "https://img.icons8.com/color/96/medal2.png"
  },
  {
    id: 4,
    name: "Prime Minister's Scout Award (අග්‍රාමාත්‍ය බාලදක්ෂ ප්‍රධානය)",
    description: "Advanced rank. Requires fitness tests, mapping navigation, organizing exploratory hikes, and public health tasks.",
    category: "Milestone",
    iconName: "prime_minister_award.png",
    defaultIcon: "https://img.icons8.com/color/96/police-badge.png"
  },
  {
    id: 5,
    name: "President's Scout Award (ජනාධිපති බාලදක්ෂ ප්‍රධානය)",
    description: "Pinnacle award. Requires 2.5 years active service, master logbook, disaster/emergency rescue service, and IT literacy.",
    category: "Milestone",
    iconName: "presidents_scout_award.png",
    defaultIcon: "https://img.icons8.com/color/96/gold-medal.png"
  },

  // 2. Technical Leadership Awards
  {
    id: 6,
    name: "Scout Master’s Award",
    description: "Signifies troop-level training instruction, patrol guidance, and wood badge leadership assistance.",
    category: "Leadership",
    iconName: "scout_masters_award.png",
    defaultIcon: "https://img.icons8.com/color/96/scout-salute.png"
  },
  {
    id: 7,
    name: "Group Scout Master’s Award",
    description: "Awarded to leaders assisting in coordinating multiple troops (Cubs, Scouts, Rovers) within the Group.",
    category: "Leadership",
    iconName: "group_scout_masters_award.png",
    defaultIcon: "https://img.icons8.com/color/96/conference-call.png"
  },
  {
    id: 8,
    name: "District Commissioner’s Award",
    description: "Awarded for exceptional service at district-level camporees, workshops, or emergency service mobilizations.",
    category: "Leadership",
    iconName: "district_commissioners_award.png",
    defaultIcon: "https://img.icons8.com/color/96/star-badge.png"
  },
  {
    id: 9,
    name: "Bushman's Thong",
    description: "Coveted braided leather cord worn on the shoulder for wilderness survival, bushcraft, tracking, and campcraft.",
    category: "Leadership",
    iconName: "bushmans_thong.png",
    defaultIcon: "https://img.icons8.com/color/96/rope.png"
  },

  // 3. Group A: Public Service (Core Compulsory Badges)
  {
    id: 10,
    name: "Ambulance / First Aider",
    description: "Demonstrate advanced first aid, CPR, injury stabilization, and transport methodologies.",
    category: "Group A: Public Service",
    iconName: "ambulance_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/first-aid-kit.png"
  },
  {
    id: 11,
    name: "Missioner / Public Health",
    description: "Run sanitation campaigns, water purification projects, and health education classes in local villages.",
    category: "Group A: Public Service",
    iconName: "missioner_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/handshake.png"
  },
  {
    id: 12,
    name: "Fire-Fighter",
    description: "Knowledge of fire safety, extinguishing materials, drills, and rescuing people in fire hazards.",
    category: "Group A: Public Service",
    iconName: "firefighter_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/fire-extinguisher.png"
  },
  {
    id: 13,
    name: "Life Saver",
    description: "Demonstrate swimming rescue methods, resuscitation techniques, and water safety standards.",
    category: "Group A: Public Service",
    iconName: "life_saver_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/lifebuoy.png"
  },
  {
    id: 14,
    name: "Public Relations / Organizer",
    description: "Organize parent meets, public events, media reporting, and recruitments for the scout branch.",
    category: "Group A: Public Service",
    iconName: "pr_organizer_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/speaker.png"
  },
  {
    id: 15,
    name: "Happy Home",
    description: "Demonstrate home management skills, child safety, cooking, budget management, and housekeeping.",
    category: "Group A: Public Service",
    iconName: "happy_home_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/home.png"
  },
  {
    id: 16,
    name: "Quartermaster / Camp Warden",
    description: "Manage camp equipment inventory, tents maintenance, stores, and campsite accounting.",
    category: "Group A: Public Service",
    iconName: "quartermaster_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/sleeping-bag.png"
  },
  {
    id: 17,
    name: "Jobman",
    description: "Master handy crafts like painting, simple carpentry, plumbing, and fixing household appliances.",
    category: "Group A: Public Service",
    iconName: "jobman_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/hammer.png"
  },

  // 4. Group B: Camp Craft & Outdoor Exploration
  {
    id: 18,
    name: "Pioneer",
    description: "Design and build scout bridges, aerial runways, and structures using lashings and poles.",
    category: "Group B: Camp Craft",
    iconName: "pioneer_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/bridge.png"
  },
  {
    id: 19,
    name: "Camper",
    description: "Camp outdoors for at least 15 nights, maintain gear, and setup safe, clean campsites.",
    category: "Group B: Camp Craft",
    iconName: "camper_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/camping.png"
  },
  {
    id: 20,
    name: "Explorer",
    description: "Complete self-sustained maps exploration walks, night navigation, and reporting.",
    category: "Group B: Camp Craft",
    iconName: "explorer_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/binoculars.png"
  },
  {
    id: 21,
    name: "Tracker",
    description: "Recognize animal footprints, map terrain routes, and solve outdoor scouting trail games.",
    category: "Group B: Camp Craft",
    iconName: "tracker_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/footprints.png"
  },
  {
    id: 22,
    name: "Navigator / Map Reader",
    description: "Interpret topographic maps, take magnetic bearings, and orient routes using a compass.",
    category: "Group B: Camp Craft",
    iconName: "navigator_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/compass.png"
  },
  {
    id: 23,
    name: "Camp Cook",
    description: "Cook outdoor patrol meals using firewood, build camp ovens, and ensure kitchen hygiene.",
    category: "Group B: Camp Craft",
    iconName: "camp_cook_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/cooking-pot.png"
  },
  {
    id: 24,
    name: "Woodcraftsman",
    description: "Identify forest tree species, carve wood handles/totems, and support environment logging safety.",
    category: "Group B: Camp Craft",
    iconName: "woodcraftsman_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/wood-axe.png"
  },
  {
    id: 25,
    name: "Climber / Mountaineer",
    description: "Master safe rock climbing procedures, rappelling techniques, and mountain rescue rules.",
    category: "Group B: Camp Craft",
    iconName: "climber_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/mountain.png"
  },

  // 5. Group C: Practical Science, IT & Technology
  {
    id: 26,
    name: "IT Literacy / Computer Programmer",
    description: "Pass base IT skills: office tools, HTML/JS programming, database setup, or networking configurations.",
    category: "Group C: Science & Tech",
    iconName: "it_literacy_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/laptop-coding.png"
  },
  {
    id: 27,
    name: "Electronics / Electrician",
    description: "Assemble electrical circuits, understand safety codes, solder, and fix home wiring issues.",
    category: "Group C: Science & Tech",
    iconName: "electronics_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/circuit.png"
  },
  {
    id: 28,
    name: "Conservationist / Ecologist",
    description: "Lead tree-planting campaigns, recycling projects, and identify endangered Galle area species.",
    category: "Group C: Science & Tech",
    iconName: "conservationist_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/globe-earth.png"
  },
  {
    id: 29,
    name: "Star Artist / Astronomer",
    description: "Locate celestial constellations, map stars, and understand lunar phases and planet movements.",
    category: "Group C: Science & Tech",
    iconName: "astronomer_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/telescope.png"
  },
  {
    id: 30,
    name: "Meteorologist",
    description: "Track weather indicators (clouds, pressure, humidity), build wind vanes, and log daily weather.",
    category: "Group C: Science & Tech",
    iconName: "meteorologist_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/cloud.png"
  },
  {
    id: 31,
    name: "Mechanic",
    description: "Maintain bicycle gears, check motor parts, grease bearings, and explain engine cycles.",
    category: "Group C: Science & Tech",
    iconName: "mechanic_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/settings.png"
  },
  {
    id: 32,
    name: "Radio Communicator / Signaller",
    description: "Master Morse code, semaphore flag signs, and operating walkie-talkies or amateur radio gears.",
    category: "Group C: Science & Tech",
    iconName: "signaller_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/walkie-talkie.png"
  },
  {
    id: 33,
    name: "Photographer",
    description: "Show photography compositions, run editing software, and archive district scout events.",
    category: "Group C: Science & Tech",
    iconName: "photographer_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/camera.png"
  },

  // 6. Group D: Hobbies, Arts & Culture
  {
    id: 34,
    name: "Linguist",
    description: "Speak and write fluently in a link language (English, Sinhala, or Tamil) or foreign languages.",
    category: "Group D: Hobbies & Culture",
    iconName: "linguist_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/language.png"
  },
  {
    id: 35,
    name: "Musician / Bugler",
    description: "Play bugle calls, parade drums, or musical instruments during district scout rallies.",
    category: "Group D: Hobbies & Culture",
    iconName: "musician_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/trumpet.png"
  },
  {
    id: 36,
    name: "Artist / Sculptor",
    description: "Create scout camp paintings, totems, sculptures, or display drawings for exhibitions.",
    category: "Group D: Hobbies & Culture",
    iconName: "artist_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/paint-brush.png"
  },
  {
    id: 37,
    name: "Athlete / Sportsman",
    description: "Qualify in physical fitness sprints, marathon rules, jumps, or play in active district tournaments.",
    category: "Group D: Hobbies & Culture",
    iconName: "athlete_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/running.png"
  },
  {
    id: 38,
    name: "Handicraftsman",
    description: "Create useful scout camp tools using bamboo, clay pot paintings, or natural rope weaves.",
    category: "Group D: Hobbies & Culture",
    iconName: "handicraftsman_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/origami.png"
  },
  {
    id: 39,
    name: "Gardener / Agriculturist",
    description: "Grow a vegetable patch, prepare compost organic soils, and name local plants/weeds.",
    category: "Group D: Hobbies & Culture",
    iconName: "gardener_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/sprout.png"
  },
  {
    id: 40,
    name: "Collector",
    description: "Maintain cataloged albums of Sri Lankan postage stamps, coins, or historic badges.",
    category: "Group D: Hobbies & Culture",
    iconName: "collector_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/open-box.png"
  },
  {
    id: 41,
    name: "Journalist / Writer",
    description: "Write columns for scout magazines, design patrol journals, and write camp log reports.",
    category: "Group D: Hobbies & Culture",
    iconName: "journalist_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/edit.png"
  },

  // 7. Specialized Group E: Air Scouting Badges
  {
    id: 42,
    name: "Model Aircraft Designer",
    description: "Build scale gliders or model planes and explain lift, thrust, and drag dynamics.",
    category: "Group E: Air Scouting",
    iconName: "model_aircraft_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/airplane.png"
  },
  {
    id: 43,
    name: "UAV / Quadcopter Designer",
    description: "Understand drone parts, flight protocols, gyroscope setups, and remote controls.",
    category: "Group E: Air Scouting",
    iconName: "drone_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/quadcopter.png"
  },
  {
    id: 44,
    name: "Air Cargo Operator",
    description: "Explain freight layouts, weight limits, and air cargo safety rules.",
    category: "Group E: Air Scouting",
    iconName: "air_cargo_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/boxcar.png"
  },
  {
    id: 45,
    name: "Aircraft Under-Wing Operator",
    description: "Demonstrate aircraft marshalling signals, fueling positions, and ramp safety guidelines.",
    category: "Group E: Air Scouting",
    iconName: "under_wing_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/support.png"
  },
  {
    id: 46,
    name: "Airport Manager",
    description: "Log runway signs, passenger gates flows, baggage systems, and airport safety protocols.",
    category: "Group E: Air Scouting",
    iconName: "airport_manager_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/airport.png"
  },

  // 8. Specialized Group F: Sea Scouting Badges
  {
    id: 47,
    name: "Seaman",
    description: "Master sailing knots, throwing life buoys, rowing coordination, and basic sea safety.",
    category: "Group F: Sea Scouting",
    iconName: "seaman_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/anchor.png"
  },
  {
    id: 48,
    name: "Helmsman",
    description: "Steer rowing boats, coordinate sail routes, and explain rudder response physics.",
    category: "Group F: Sea Scouting",
    iconName: "helmsman_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/ship-wheel.png"
  },
  {
    id: 49,
    name: "Boatswain",
    description: "Rig sailboat masts, inspect hull leaks, and organize boat maintenance stores.",
    category: "Group F: Sea Scouting",
    iconName: "boatswain_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/lifebuoy.png"
  },
  {
    id: 50,
    name: "Coxswain",
    description: "Lead sailing crews, steer motor boats, and command life-saving sea drills.",
    category: "Group F: Sea Scouting",
    iconName: "coxswain_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/compass.png"
  },
  {
    id: 51,
    name: "Marine Navigator",
    description: "Chart sea coordinates, read marine lighthouses maps, and explain tidal patterns.",
    category: "Group F: Sea Scouting",
    iconName: "marine_navigator_badge.png",
    defaultIcon: "https://img.icons8.com/color/96/around-the-globe.png"
  },

  // 9. Group G: Global & Alignment Badges
  {
    id: 52,
    name: "International Friendship Badge",
    description: "Develop pen-pal links with foreign scouts and understand global scout structures.",
    category: "Group G: Global Alignment",
    iconName: "international_friendship.png",
    defaultIcon: "https://img.icons8.com/color/96/around-the-globe.png"
  },
  {
    id: 53,
    name: "World Scout Environment Badge",
    description: "Run school water recycling plants, combat local pollution, and clean shores.",
    category: "Group G: Global Alignment",
    iconName: "world_scout_environment.png",
    defaultIcon: "https://img.icons8.com/color/96/sprout.png"
  },
  {
    id: 54,
    name: "Scouts of the World Award (SWA)",
    description: "Pinnacle global badge. Complete 100 hours service in environment, development, or peace projects.",
    category: "Group G: Global Alignment",
    iconName: "scouts_of_the_world.png",
    defaultIcon: "https://img.icons8.com/color/96/medal.png"
  }
];

async function seedDatabaseAndBlob() {
  console.log("Connecting to SQL database...");
  const pool = await connectToDatabase();
  if (!pool) {
    console.error("Database connection failed. Exiting.");
    process.exit(1);
  }

  try {
    // 1. Schema migration: Ensure column types support Unicode (NVARCHAR)
    console.log("Migrating database schema: Altering columns to support Unicode (NVARCHAR)...");
    await pool.request().query(`
      ALTER TABLE Badges ALTER COLUMN BadgeName NVARCHAR(200) NOT NULL;
      ALTER TABLE Badges ALTER COLUMN Description NVARCHAR(MAX) NULL;
      IF NOT EXISTS (
        SELECT * FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_NAME = 'Badges' AND COLUMN_NAME = 'Category'
      )
      BEGIN
        ALTER TABLE Badges ADD Category NVARCHAR(100) NULL;
      END
      ELSE
      BEGIN
        ALTER TABLE Badges ALTER COLUMN Category NVARCHAR(100) NULL;
      END
    `);
    console.log("Schema migration complete.");

    // 2. Clear tables to perform clean seed
    console.log("Clearing existing ScoutBadges junction records...");
    await pool.request().query("DELETE FROM ScoutBadges;");
    console.log("Clearing existing Badges records...");
    await pool.request().query("DELETE FROM Badges;");

    // 3. Process each badge (Download, upload to Blob, insert into SQL)
    console.log(`Starting seeding of ${SRI_LANKA_BADGES.length} badges...`);
    for (const badge of SRI_LANKA_BADGES) {
      console.log(`Processing ID #${badge.id}: ${badge.name}...`);
      let iconUrl = badge.defaultIcon;

      try {
        console.log(`  Downloading default icon from: ${badge.defaultIcon}`);
        const buffer = await downloadImage(badge.defaultIcon);
        
        console.log(`  Uploading to Blob Storage as: badges/${badge.iconName}`);
        const uploadedUrl = await uploadToBlob(buffer, `badges/${badge.iconName}`);
        
        if (uploadedUrl) {
          iconUrl = uploadedUrl;
          console.log(`  Successfully uploaded! Blob URL: ${iconUrl}`);
        } else {
          console.log(`  Upload returned null. Falling back to default URL.`);
        }
      } catch (err) {
        console.warn(`  Failed to download/upload icon: ${err.message}. Falling back to default URL.`);
      }

      // 4. Insert into database
      await pool.request()
        .input("BadgeID", sql.Int, badge.id)
        .input("BadgeName", sql.NVarChar(200), badge.name)
        .input("Description", sql.NVarChar(sql.MAX), badge.description)
        .input("IconUrl", sql.VarChar(500), iconUrl)
        .input("Category", sql.NVarChar(100), badge.category)
        .query(`
          SET IDENTITY_INSERT Badges ON;
          INSERT INTO Badges (BadgeID, BadgeName, Description, IconUrl, Category)
          VALUES (@BadgeID, @BadgeName, @Description, @IconUrl, @Category);
          SET IDENTITY_INSERT Badges OFF;
        `);
    }

    console.log("\nSeeding completed successfully!");
  } catch (error) {
    console.error("Database seeding crashed:", error);
  } finally {
    await sql.close();
    process.exit(0);
  }
}

seedDatabaseAndBlob();
