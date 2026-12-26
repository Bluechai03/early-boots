import type { Schema, Struct } from '@strapi/strapi';

export interface SharedFact extends Struct.ComponentSchema {
  collectionName: 'components_shared_facts';
  info: {
    description: 'A few big words and a small line under them';
    displayName: 'Short fact';
    icon: 'information';
  };
  attributes: {
    label: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 40;
      }>;
    value: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 14;
      }>;
  };
}

export interface SharedPhoto extends Struct.ComponentSchema {
  collectionName: 'components_shared_photos';
  info: {
    description: 'A picture with its caption and the credit for whoever took it';
    displayName: 'Photo';
    icon: 'picture';
  };
  attributes: {
    caption: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 60;
      }>;
    credit: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 160;
      }>;
    creditUrl: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 300;
      }>;
    image: Schema.Attribute.Media<'images'> & Schema.Attribute.Required;
  };
}

export interface SharedSeo extends Struct.ComponentSchema {
  collectionName: 'components_shared_seos';
  info: {
    displayName: 'Search and sharing';
    icon: 'search';
  };
  attributes: {
    description: Schema.Attribute.Text &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 160;
      }>;
    title: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 60;
      }>;
  };
}

export interface TripDeparture extends Struct.ComponentSchema {
  collectionName: 'components_trip_departures';
  info: {
    description: 'Past dates disappear from the website by themselves';
    displayName: 'Date';
    icon: 'calendar';
  };
  attributes: {
    date: Schema.Attribute.Date & Schema.Attribute.Required;
    isFull: Schema.Attribute.Boolean &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<false>;
  };
}

export interface TripElevationPoint extends Struct.ComponentSchema {
  collectionName: 'components_trip_elevation_points';
  info: {
    description: 'The website draws the route profile and works out the distance from these';
    displayName: 'Height along the route';
    icon: 'chartCircle';
  };
  attributes: {
    km: Schema.Attribute.Decimal &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMax<
        {
          min: 0;
        },
        number
      >;
    metres: Schema.Attribute.Integer &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMax<
        {
          min: 0;
        },
        number
      >;
  };
}

export interface TripItem extends Struct.ComponentSchema {
  collectionName: 'components_trip_items';
  info: {
    displayName: 'Thing to bring';
    icon: 'shirt';
  };
  attributes: {
    name: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 40;
      }>;
    note: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 60;
      }>;
    picture: Schema.Attribute.Enumeration<
      ['Water', 'Hat', 'Shoes', 'Snacks', 'Torch']
    > &
      Schema.Attribute.Required;
  };
}

export interface TripMap extends Struct.ComponentSchema {
  collectionName: 'components_trip_maps';
  info: {
    description: 'A map picture and the route drawn on it';
    displayName: 'Map';
    icon: 'pinMap';
  };
  attributes: {
    image: Schema.Attribute.Media<'images'> & Schema.Attribute.Required;
    line: Schema.Attribute.JSON & Schema.Attribute.Required;
  };
}

export interface TripStop extends Struct.ComponentSchema {
  collectionName: 'components_trip_stops';
  info: {
    description: 'Something worth knowing at one point along the route';
    displayName: 'Stop';
    icon: 'walk';
  };
  attributes: {
    km: Schema.Attribute.Decimal &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMax<
        {
          min: 0;
        },
        number
      >;
    text: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 120;
      }>;
    title: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 40;
      }>;
  };
}

declare module '@strapi/strapi' {
  export namespace Public {
    export interface ComponentSchemas {
      'shared.fact': SharedFact;
      'shared.photo': SharedPhoto;
      'shared.seo': SharedSeo;
      'trip.departure': TripDeparture;
      'trip.elevation-point': TripElevationPoint;
      'trip.item': TripItem;
      'trip.map': TripMap;
      'trip.stop': TripStop;
    }
  }
}
